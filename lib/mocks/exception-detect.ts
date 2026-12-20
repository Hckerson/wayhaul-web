import { TIME_MS } from "@/lib/constants";
import { MOCK_EXCEPTION_RULES, MOCK_EXCEPTION_TEXT } from "@/lib/data/mocks/exceptions";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_QUOTE_POLICY } from "@/lib/data/mocks/quote-requests";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { TRACKED_STATUSES, TRACKING } from "@/lib/loads/constants";
import { minutesSince } from "@/lib/loads/tracking";
import { stopMoment } from "@/lib/loads/view";
import { amendments, proposerOf, statusOf as amendmentStatus } from "@/lib/mocks/amendment-store";
import { complianceDetections } from "@/lib/mocks/compliance-affected";
import { etaOf, latestPosition } from "@/lib/mocks/fleet";
import { freightStore } from "@/lib/mocks/freight-store";
import { deadlineOf, quoteRequests } from "@/lib/mocks/quote-request-store";
import { mockStore } from "@/lib/mocks/store";
import type { MockDetection, MockLoad, MockStop } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

const { rules, evidence } = MOCK_EXCEPTION_TEXT;
const ROUND = 10;
const hoursText = (ms: number) => String(Math.round((ms / TIME_MS.hour) * ROUND) / ROUND);
const zoneOf = (stop: MockStop) => MOCK_FACILITIES[stop.facility].timeZone;
const moment = (iso: string, stop: MockStop) => stopMoment(iso, zoneOf(stop));
const windowOf = (stop: MockStop) => fillTemplate(evidence.window, { stop: MOCK_FACILITIES[stop.facility].city, window: `${moment(stop.windowStart, stop)} – ${moment(stop.windowEnd, stop)}` });
const carrierLine = (load: MockLoad) => (load.carrier ? fillTemplate(evidence.carrier, { carrier: MOCK_ORGANISATIONS[load.carrier]?.name ?? load.carrier }) : evidence.noCarrier);
const found = (load: MockLoad, fields: Omit<MockDetection, "loadId" | "detentionCents">): MockDetection => ({ ...fields, loadId: load.id, detentionCents: null });

const trackingGap = (load: MockLoad, now: number) => {
    const latest = TRACKED_STATUSES.includes(load.status) ? latestPosition(load, now) : null;
    const minutes = latest ? Math.round(minutesSince(latest.recordedAt, now)) : 0;
    if (!latest || minutes < TRACKING.staleMinutes) return [];
    const ahead = load.stops.find((stop) => !stop.arrivedAt) ?? load.stops[load.stops.length - 1];
    return [
        found(load, {
            type: "trackingGap",
            severity: minutes >= TRACKING.exceptionMinutes ? "high" : "medium",
            rule: fillTemplate(rules.trackingGap, { minutes: String(minutes), threshold: String(minutes >= TRACKING.exceptionMinutes ? TRACKING.exceptionMinutes : TRACKING.staleMinutes) }),
            evidence: [fillTemplate(evidence.position, { city: latest.city, time: moment(latest.recordedAt, ahead), source: MOCK_EXCEPTION_TEXT.sources[latest.source] }), windowOf(ahead), carrierLine(load)],
            raisedAt: Date.parse(latest.recordedAt) + TRACKING.staleMinutes * TIME_MS.minute,
        }),
    ];
};

const lateEta = (load: MockLoad, now: number) => {
    const eta = etaOf(load, now);
    const ahead = load.stops.find((stop) => !stop.arrivedAt);
    if (!eta?.late || !ahead) return [];
    const minutes = Math.max(0, Math.round((Date.parse(eta.at) - Date.parse(ahead.windowEnd)) / TIME_MS.minute));
    return [
        found(load, {
            type: "lateEta",
            severity: minutes >= MOCK_EXCEPTION_RULES.lateHighMinutes ? "high" : "medium",
            rule: fillTemplate(rules.lateEta, { stop: MOCK_FACILITIES[ahead.facility].city, minutes: String(minutes) }),
            evidence: [fillTemplate(evidence.eta, { time: moment(eta.at, ahead), confidence: eta.confidence }), windowOf(ahead), carrierLine(load)],
            raisedAt: now,
        }),
    ];
};

const beforePickup = (load: MockLoad, status: MockLoad["status"], hours: number, now: number) => {
    const pickup = load.stops[0];
    const left = Date.parse(pickup.windowStart) - now;
    return load.status === status && left < hours * TIME_MS.hour ? { pickup, left } : null;
};

const unassigned = (load: MockLoad, now: number) => {
    const due = load.driver ? null : beforePickup(load, "Booked", MOCK_EXCEPTION_RULES.unassignedHours, now);
    if (!due) return [];
    const threshold = String(MOCK_EXCEPTION_RULES.unassignedHours);
    return [
        found(load, {
            type: "unassigned",
            severity: due.left <= 0 ? "critical" : "high",
            rule: fillTemplate(rules.unassigned, { hours: hoursText(Math.max(0, due.left)), threshold }),
            evidence: [windowOf(due.pickup), carrierLine(load)],
            raisedAt: Date.parse(due.pickup.windowStart) - MOCK_EXCEPTION_RULES.unassignedHours * TIME_MS.hour,
        }),
    ];
};

const uncovered = (load: MockLoad, now: number) => {
    const due = beforePickup(load, "Posted", MOCK_EXCEPTION_RULES.uncoveredHours, now);
    if (!due) return [];
    return [
        found(load, {
            type: "uncovered",
            severity: due.left < MOCK_EXCEPTION_RULES.uncoveredHours * TIME_MS.hour / 4 ? "high" : "medium",
            rule: fillTemplate(rules.uncovered, { hours: hoursText(Math.max(0, due.left)), threshold: String(MOCK_EXCEPTION_RULES.uncoveredHours) }),
            evidence: [windowOf(due.pickup), evidence.noCarrier],
            raisedAt: Date.parse(due.pickup.windowStart) - MOCK_EXCEPTION_RULES.uncoveredHours * TIME_MS.hour,
        }),
    ];
};

const lapsedAmendments = (now: number) =>
    [...amendments().values()].flatMap((amendment) => {
        const load = freightStore().loads.get(amendment.loadId);
        if (!load || amendmentStatus(amendment, now) !== "lapsed") return [];
        const deadline = new Date(amendment.respondBy).toISOString();
        const proposer = proposerOf(amendment)?.name ?? MOCK_EXCEPTION_TEXT.system;
        return [
            found(load, {
                type: "amendmentLapsed",
                severity: amendment.material ? "high" : "medium",
                rule: fillTemplate(rules.amendmentLapsed, { amendment: amendment.id }),
                evidence: [fillTemplate(evidence.amendment, { proposer, time: moment(deadline, load.stops[0]) }), carrierLine(load)],
                raisedAt: amendment.respondBy,
            }),
        ];
    });

const overdueQuotes = (now: number) =>
    [...quoteRequests().values()].flatMap((request) => {
        const load = freightStore().loads.get(request.draftId);
        const deadline = deadlineOf(request);
        if (!load || request.status !== "requested" || deadline > now) return [];
        const name = mockStore().users.get(request.requestedBy)?.name ?? request.requestedBy;
        return [
            found(load, {
                type: "quoteOverdue",
                severity: now - deadline > TIME_MS.hour ? "high" : "medium",
                rule: fillTemplate(rules.quoteOverdue, { minutes: String(Math.round((now - deadline) / TIME_MS.minute)), threshold: String(MOCK_QUOTE_POLICY.responseHours) }),
                evidence: [fillTemplate(evidence.requested, { name, time: moment(new Date(request.requestedAt).toISOString(), load.stops[0]) })],
                raisedAt: deadline,
            }),
        ];
    });

export const detect = (now: number): MockDetection[] => {
    const loads = [...freightStore().loads.values()];
    return [
        ...loads.flatMap((load) => [...trackingGap(load, now), ...lateEta(load, now), ...unassigned(load, now), ...uncovered(load, now)]),
        ...lapsedAmendments(now),
        ...overdueQuotes(now),
        ...complianceDetections(now),
    ];
};

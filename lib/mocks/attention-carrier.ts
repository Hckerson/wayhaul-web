import { can } from "@/lib/auth/capabilities";
import { hasAnyRole } from "@/lib/auth/roles";
import { TIME_MS } from "@/lib/constants";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { MOCK_AMENDMENT_TEXT } from "@/lib/data/mocks/amendments";
import { MOCK_ATTENTION } from "@/lib/data/mocks/carrier-dashboard";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_STANDING } from "@/lib/data/mocks/standing";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { assignmentDeadline } from "@/lib/fleet/time";
import { TRACKING } from "@/lib/loads/constants";
import { minutesSince } from "@/lib/loads/tracking";
import { openAmendmentOf } from "@/lib/mocks/amendment-store";
import { hasPod } from "@/lib/mocks/driver-trips";
import { etaOf, latestPosition } from "@/lib/mocks/fleet";
import { fleetCarrier } from "@/lib/mocks/fleet-plan";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { offersTo } from "@/lib/mocks/tender-progress";
import type { AttentionType, LoadStatus, MockLoad } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

const MOVING: ReadonlySet<LoadStatus> = new Set(["Dispatched", "AtPickup", "InTransit", "AtDelivery"]);

const { reasons } = MOCK_ATTENTION;

const ACTIONS: Partial<Record<AttentionType, NonNullable<AttentionItemDto["action"]>>> = { needsAssignment: "assign", tenderAwaiting: "respondTender" };

const iso = (instant: number) => new Date(instant).toISOString();

const facilityOf = (load: MockLoad, at: "first" | "last") => MOCK_FACILITIES[load.stops[at === "first" ? 0 : load.stops.length - 1].facility];

const loadItem = (load: MockLoad, type: AttentionType, reason: string, deadline: number | null, actionable = false): AttentionItemDto => ({
    id: `${type}:${load.id}`,
    type,
    subjectId: load.id,
    subjectLabel: fillTemplate(MOCK_ATTENTION.subject, { load: load.id, from: facilityOf(load, "first").city, to: facilityOf(load, "last").city }),
    reason,
    deadline: deadline === null ? null : iso(deadline),
    timeZone: deadline === null ? null : facilityOf(load, "first").timeZone,
    action: ACTIONS[type] ?? null,
    actionable,
});

const exceptionOf = (load: MockLoad, now: number) => {
    const city = facilityOf(load, "last").city;
    const latest = latestPosition(load, now);
    const silent = latest ? Math.round(minutesSince(latest.recordedAt, now)) : 0;
    if (silent >= TRACKING.exceptionMinutes) return fillTemplate(reasons.silent, { minutes: String(silent), city });
    return etaOf(load, now)?.late ? fillTemplate(reasons.late, { city }) : null;
};

const loadItems = (load: MockLoad, caller: MockCaller, now: number): AttentionItemDto[] => {
    if (load.status === "Booked" && !load.driver) {
        const reason = fillTemplate(reasons.needsAssignment, { city: facilityOf(load, "first").city });
        return [loadItem(load, "needsAssignment", reason, assignmentDeadline(load.stops[0].windowStart), can(caller.user.roles, "assignLoad"))];
    }
    if (load.status === "Delivered" && !hasPod(load)) return [loadItem(load, "podMissing", fillTemplate(reasons.podMissing, { city: facilityOf(load, "last").city }), null)];
    const exception = MOVING.has(load.status) ? exceptionOf(load, now) : null;
    return exception ? [loadItem(load, "exceptionOnLoad", exception, null)] : [];
};

const amendmentItems = (load: MockLoad, caller: MockCaller, now: number): AttentionItemDto[] => {
    const open = openAmendmentOf(load.id, now);
    if (open?.status !== "open" || open.respondBy <= now) return [];
    const reason = fillTemplate(MOCK_AMENDMENT_TEXT.attention, { shipper: MOCK_ORGANISATIONS[load.shipper].name });
    return [{ ...loadItem(load, "amendmentAwaiting", reason, open.respondBy, can(caller.user.roles, "assignLoad")), id: `amendmentAwaiting:${open.id}`, amendmentId: open.id }];
};

const documentItem = (carrier: string, inDays: number, now: number): AttentionItemDto => ({
    id: `documentExpiring:${carrier}`,
    type: "documentExpiring",
    subjectId: carrier,
    subjectLabel: MOCK_ATTENTION.insurance,
    reason: fillTemplate(reasons.documentExpiring, { days: String(inDays) }),
    deadline: iso(now + inDays * TIME_MS.day),
    timeZone: null,
    action: null,
    actionable: false,
});

const documentItems = (carrier: string, caller: MockCaller, now: number): AttentionItemDto[] => {
    if (!hasAnyRole(caller.user.roles, ["carrier.admin"])) return [];
    return (MOCK_STANDING[carrier] ?? []).flatMap((seed) => (seed.type === "insuranceExpiring" && seed.inDays !== undefined ? [documentItem(carrier, seed.inDays, now)] : []));
};

export const carrierAttention = (caller: MockCaller, now: number): AttentionItemDto[] => {
    const carrier = fleetCarrier(caller);
    if (!carrier) return [];
    const loads = [...freightStore().loads.values()].filter((load) => load.carrier === carrier);
    const tenders = offersTo(carrier, now).map(({ load, endsAt }) =>
        loadItem(load, "tenderAwaiting", fillTemplate(reasons.tenderAwaiting, { city: facilityOf(load, "first").city }), Date.parse(endsAt), can(caller.user.roles, "bookLoad")),
    );
    return [...tenders, ...loads.flatMap((load) => amendmentItems(load, caller, now)), ...loads.flatMap((load) => loadItems(load, caller, now)), ...documentItems(carrier, caller, now)];
};

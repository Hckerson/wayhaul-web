import { hasAnyRole } from "@/lib/auth/roles";
import { TIME_MS } from "@/lib/constants";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { MOCK_ATTENTION } from "@/lib/data/mocks/carrier-dashboard";
import { MOCK_SHIPPER_ATTENTION as SEED } from "@/lib/data/mocks/attention-shipper";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { TRACKING } from "@/lib/loads/constants";
import { minutesSince } from "@/lib/loads/tracking";
import { lapse } from "@/lib/mocks/approval-completers";
import { approvalStore } from "@/lib/mocks/approval-store";
import { decides } from "@/lib/mocks/approval-views";
import { bidStore } from "@/lib/mocks/bid-store";
import { hasPod } from "@/lib/mocks/driver-trips";
import { etaOf, latestPosition } from "@/lib/mocks/fleet";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { invoiceOf } from "@/lib/mocks/invoice-store";
import type { AttentionType, LoadStatus, MockLoad } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

const MOVING: ReadonlySet<LoadStatus> = new Set(["AtPickup", "InTransit", "AtDelivery"]);
const SERVICE = ["shipper.admin", "shipper.member", "shipper.approver"] as const;
const MONEY = ["shipper.admin", "shipper.finance"] as const;
const { reasons } = SEED;

const iso = (instant: number) => new Date(instant).toISOString();
const facilityOf = (load: MockLoad, at: "first" | "last") => MOCK_FACILITIES[load.stops[at === "first" ? 0 : load.stops.length - 1].facility];

const item = (load: MockLoad, type: AttentionType, reason: string, deadline: number | null, action: AttentionItemDto["action"] = null): AttentionItemDto => ({
    id: `${type}:${load.id}`,
    type,
    subjectId: load.id,
    subjectLabel: fillTemplate(MOCK_ATTENTION.subject, { load: load.id, from: facilityOf(load, "first").city, to: facilityOf(load, "last").city }),
    reason,
    deadline: deadline === null ? null : iso(deadline),
    timeZone: deadline === null ? null : facilityOf(load, "first").timeZone,
    action,
    actionable: action !== null,
});

const approvalItems = (caller: MockCaller, now: number): AttentionItemDto[] =>
    [...approvalStore().requests.values()].flatMap((request) => {
        lapse(request, now);
        const load = freightStore().loads.get(request.loadId);
        const decider = decides(caller, request.organisation) && request.requester !== caller.user.email;
        if (!load || request.status !== "pending" || request.organisation !== caller.organisation || (!decider && request.requester !== caller.user.email)) return [];
        const type = decider ? "approvalAwaiting" : "approvalRequested";
        const carrier = request.bidId ? (bidStore().get(request.bidId)?.carrier ?? "") : "";
        const reason = fillTemplate(request.type === "bid" ? reasons.bid[type] : reasons[type], { carrier: MOCK_ORGANISATIONS[carrier]?.name ?? carrier });
        return [{ ...item(load, type, reason, Date.parse(request.deadline), decider ? "decideApproval" : null), id: `${type}:${request.id}`, approvalId: request.id }];
    });

const serviceItems = (load: MockLoad, now: number): AttentionItemDto[] => {
    const pickup = Date.parse(load.stops[0].windowStart);
    const last = facilityOf(load, "last");
    if (load.status === "Posted" && pickup - now <= SEED.uncoveredHours * TIME_MS.hour) {
        return [item(load, "uncoveredNearPickup", fillTemplate(reasons.uncovered, { city: facilityOf(load, "first").city }), pickup)];
    }
    if (load.status === "Delivered" && !hasPod(load)) return [item(load, "podPending", fillTemplate(reasons.podPending, { city: last.city }), null)];
    if (!MOVING.has(load.status)) return [];
    const latest = latestPosition(load, now);
    const silent = latest ? Math.round(minutesSince(latest.recordedAt, now)) : 0;
    if (silent >= TRACKING.exceptionMinutes) return [item(load, "trackingException", fillTemplate(reasons.silent, { minutes: String(silent), city: last.city }), null)];
    return etaOf(load, now)?.late ? [item(load, "lateEta", fillTemplate(reasons.late, { city: last.city }), Date.parse(load.stops[load.stops.length - 1].windowEnd))] : [];
};

const invoiceItem = (load: MockLoad, now: number): AttentionItemDto[] => {
    if (load.status !== "Invoiced") return [];
    const invoice = invoiceOf(load);
    const due = Date.parse(invoice.dueAt);
    if (invoice.status !== "open" || due - now > SEED.invoiceDueDays * TIME_MS.day) return [];
    return [
        {
            id: `invoiceDue:${invoice.id}`,
            type: "invoiceDue",
            subjectId: invoice.id,
            subjectLabel: invoice.number,
            reason: fillTemplate(reasons.invoiceDue, { amount: formatMoney(invoice.totalCents - invoice.paidCents, invoice.currency), load: load.id }),
            deadline: invoice.dueAt,
            timeZone: null,
            action: null,
            actionable: false,
        },
    ];
};

export const shipperAttention = (caller: MockCaller, now: number): AttentionItemDto[] => {
    const { organisation, side, user } = caller;
    if (!organisation || side !== "shipper") return [];
    const service = hasAnyRole(user.roles, SERVICE);
    const money = hasAnyRole(user.roles, MONEY);
    const loads = [...freightStore().loads.values()].filter((load) => load.shipper === organisation);
    return [...(service ? [...approvalItems(caller, now), ...loads.flatMap((load) => serviceItems(load, now))] : []), ...(money ? loads.flatMap((load) => invoiceItem(load, now)) : [])];
};

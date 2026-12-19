import type { AttentionItemDto } from "@/lib/contract/schemas";
import { MOCK_ATTENTION } from "@/lib/data/mocks/carrier-dashboard";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_OPS_DASHBOARD } from "@/lib/data/mocks/ops-dashboard";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { hasAnyRole } from "@/lib/auth/roles";
import { CURRENCY } from "@/lib/loads/constants";
import { exceptionStore } from "@/lib/mocks/exception-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { deadlineOf, quoteRequests } from "@/lib/mocks/quote-request-store";
import { OPS_ACTOR_ROLES } from "@/lib/ops/constants";
import type { AttentionType, MockLoad } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

const { attention } = MOCK_OPS_DASHBOARD;
const iso = (instant: number) => new Date(instant).toISOString();
const subjectOf = (load: MockLoad) =>
    fillTemplate(MOCK_ATTENTION.subject, { load: load.id, from: MOCK_FACILITIES[load.stops[0].facility].city, to: MOCK_FACILITIES[load.stops[load.stops.length - 1].facility].city });

const itemOf = (load: MockLoad, type: AttentionType, id: string, reason: string, deadline: number | null, exceptionId: string | null): AttentionItemDto => ({
    id: `${type}:${id}`,
    type,
    subjectId: type === "quoteAwaiting" ? id : load.id,
    subjectLabel: subjectOf(load),
    reason,
    deadline: deadline === null ? null : iso(deadline),
    timeZone: deadline === null ? null : MOCK_FACILITIES[load.stops[0].facility].timeZone,
    action: null,
    actionable: false,
    exceptionId,
});

export const opsAttention = (caller: MockCaller, now: number): AttentionItemDto[] => {
    const loads = freightStore().loads;
    const open = [...exceptionStore(now).values()].filter((record) => record.status === "open");
    const mine = open.flatMap((record) => {
        const load = loads.get(record.loadId);
        return load && record.owner?.id === caller.user.id ? [itemOf(load, "exceptionAssigned", record.id, fillTemplate(attention.assigned, { type: EXCEPTION_COPY.types[record.type] }), null, record.id)] : [];
    });
    if (!hasAnyRole(caller.user.roles, OPS_ACTOR_ROLES)) return mine;
    const detention = open.flatMap((record) => {
        const load = loads.get(record.loadId);
        const approved = record.history.some((entry) => entry.kind === "detentionApproved");
        return load && record.type === "detention" && !approved && record.owner?.id !== caller.user.id
            ? [itemOf(load, "detentionAwaiting", record.id, fillTemplate(attention.detention, { amount: formatMoney(record.detentionCents ?? 0, CURRENCY) }), null, record.id)]
            : [];
    });
    const quotes = [...quoteRequests().values()].flatMap((request) => {
        const load = loads.get(request.draftId);
        return load && request.status === "requested" && (request.owner === null || request.owner.id === caller.user.id) ? [itemOf(load, "quoteAwaiting", request.id, attention.quote, deadlineOf(request), null)] : [];
    });
    return [...mine, ...detention, ...quotes];
};

export const financeAttention = (_caller: MockCaller, now: number): AttentionItemDto[] =>
    [...exceptionStore(now).values()].flatMap((record) => {
        const load = freightStore().loads.get(record.loadId);
        const approved = record.history.some((entry) => entry.kind === "detentionApproved");
        return load && record.status === "open" && record.type === "detention" && !approved
            ? [itemOf(load, "detentionAwaiting", record.id, fillTemplate(attention.detention, { amount: formatMoney(record.detentionCents ?? 0, CURRENCY) }), null, record.id)]
            : [];
    });

import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { CoverageRiskItemDto, RetenderOutcomeDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_OPS_DASHBOARD } from "@/lib/data/mocks/ops-dashboard";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { hasAnyRole } from "@/lib/auth/roles";
import { exceptionStore } from "@/lib/mocks/exception-store";
import { withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { startTender } from "@/lib/mocks/tender-progress";
import { progressOf, tenderStore } from "@/lib/mocks/tender-engine";
import { OPS_ACTOR_ROLES, OPS_DASHBOARD, OPS_DASHBOARD_ROLES } from "@/lib/ops/constants";
import type { ExceptionSeverity, ExceptionType, MockHandler, MockLoad } from "@/lib/types";
import { coverageQuerySchema, retenderSchema } from "@/lib/validations/ops-dashboard";
import { queryOf } from "@/lib/validations/freight";

const { messages } = MOCK_OPS_DASHBOARD;
const holder = globalThis as typeof globalThis & { haulrRetenders?: Map<string, RetenderOutcomeDto[]> };
const iso = (instant: number) => new Date(instant).toISOString();
const placeOf = (load: MockLoad, index: number) => {
    const facility = MOCK_FACILITIES[load.stops[index].facility];
    return `${facility.city}, ${facility.region}`;
};

export const forOps = (handler: Parameters<typeof withCaller>[0], actorsOnly = false): MockHandler =>
    withCaller((request, params, caller) => {
        if (!hasAnyRole(caller.user.roles, actorsOnly ? OPS_ACTOR_ROLES : OPS_DASHBOARD_ROLES)) return fail(HTTP_STATUS.forbidden, actorsOnly ? messages.readOnly : messages.forbidden, request.path);
        return handler(request, params, caller);
    });

const openExceptions = (now: number) => [...exceptionStore(now).values()].filter((record) => record.status === "open");

export const exceptionSummary = forOps((_request, _params, caller: MockCaller) => {
    const now = new Date().getTime();
    const open = openExceptions(now);
    const counts = new Map<string, { type: ExceptionType; severity: ExceptionSeverity; count: number }>();
    open.forEach(({ type, severity }) => {
        const key = `${type}:${severity}`;
        counts.set(key, { type, severity, count: (counts.get(key)?.count ?? 0) + 1 });
    });
    const unclaimed = open.filter((record) => record.owner === null);
    const oldest = (records: typeof open) => (records.length ? iso(Math.min(...records.map((record) => record.raisedAt))) : null);
    return ok(HTTP_STATUS.ok, {
        counts: [...counts.values()],
        open: open.length,
        unclaimed: unclaimed.length,
        mine: open.filter((record) => record.owner?.id === caller.user.id).length,
        oldestOpenAt: oldest(open),
        oldestUnclaimedAt: oldest(unclaimed),
        canClaim: hasAnyRole(caller.user.roles, OPS_ACTOR_ROLES),
        checkedAt: iso(now),
    });
});

const tenderStateOf = (load: MockLoad, now: number): CoverageRiskItemDto["tenderState"] => {
    const tender = tenderStore().tenders.get(load.id);
    if (!tender) return "none";
    const { state } = progressOf(tender, load, now);
    return state === "accepted" ? "offering" : state;
};

const STATE_WEIGHT: Record<CoverageRiskItemDto["tenderState"], number> = { none: 30, offering: 0, openMarket: 20, unfilled: 35 };

const riskOf = (load: MockLoad, now: number): CoverageRiskItemDto => {
    const pickup = load.stops[0];
    const facility = MOCK_FACILITIES[pickup.facility];
    const left = Math.max(0, Date.parse(pickup.windowStart) - now);
    const tenderState = tenderStateOf(load, now);
    const score = Math.min(100, Math.round((1 - left / (OPS_DASHBOARD.riskHours * TIME_MS.hour)) * 75) + STATE_WEIGHT[tenderState]);
    const tender = tenderStore().tenders.get(load.id);
    const exception = openExceptions(now).find((record) => record.loadId === load.id && record.type === "uncovered");
    return {
        loadId: load.id,
        reference: load.id,
        shipper: MOCK_ORGANISATIONS[load.shipper]?.name ?? load.shipper,
        origin: placeOf(load, 0),
        destination: placeOf(load, load.stops.length - 1),
        pickupStart: pickup.windowStart,
        pickupEnd: pickup.windowEnd,
        timeZone: facility.timeZone,
        band: score >= OPS_DASHBOARD.riskBands.high ? "high" : score >= OPS_DASHBOARD.riskBands.medium ? "medium" : "low",
        score,
        tenderState,
        offersSent: tender ? progressOf(tender, load, now).steps.filter((step) => step.outcome !== "waiting").length : 0,
        exceptionId: exception?.id ?? null,
    };
};

export const atRisk = (now: number) =>
    [...freightStore().loads.values()]
        .filter((load) => load.status === "Posted" && Date.parse(load.stops[0].windowEnd) > now && Date.parse(load.stops[0].windowStart) - now <= OPS_DASHBOARD.riskHours * TIME_MS.hour)
        .map((load) => riskOf(load, now))
        .sort((first, second) => second.score - first.score || first.loadId.localeCompare(second.loadId));

export const coverageRisk = forOps(({ path }) => {
    const query = coverageQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    const { cursor, limit = OPS_DASHBOARD.pageSize } = query.data;
    const now = new Date().getTime();
    const all = atRisk(now);
    const start = cursor ? all.findIndex((item) => item.loadId === cursor) + 1 : 0;
    const items = all.slice(start, start + limit);
    return ok(HTTP_STATUS.ok, { items, nextCursor: start + limit < all.length ? (items.at(-1)?.loadId ?? null) : null, total: all.length, checkedAt: iso(now) });
});

const retenderOne = (loadId: string, now: number): RetenderOutcomeDto => {
    const load = freightStore().loads.get(loadId);
    if (!load) return { loadId, reference: null, outcome: "notFound", carriers: 0 };
    if (load.status === "Cancelled") return { loadId, reference: load.id, outcome: "cancelled", carriers: 0 };
    if (load.status !== "Posted") return { loadId, reference: load.id, outcome: "booked", carriers: 0 };
    const tender = tenderStore().tenders.get(load.id);
    if (tender) Object.assign(tender, { startedAt: now, declined: new Map(), skippedAt: null, skippedBy: null });
    else startTender(load, "waterfall", now);
    const carriers = tenderStore().tenders.get(load.id)?.carriers.length ?? 0;
    return { loadId, reference: load.id, outcome: carriers ? "retendered" : "openMarket", carriers };
};

export const retender = forOps(({ path, body }) => {
    const input = retenderSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const done = (holder.haulrRetenders ??= new Map());
    const known = done.get(input.data.idempotencyKey);
    if (known) return ok(HTTP_STATUS.ok, { outcomes: known });
    const now = new Date().getTime();
    const outcomes = [...new Set(input.data.loadIds)].map((loadId) => retenderOne(loadId, now));
    done.set(input.data.idempotencyKey, outcomes);
    return ok(HTTP_STATUS.ok, { outcomes });
}, true);

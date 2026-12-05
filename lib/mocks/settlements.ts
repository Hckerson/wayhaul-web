import { format } from "date-fns";
import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { QuickPayOutcomeDto, QuickPayQuoteDto } from "@/lib/contract/schemas";
import { MOCK_SETTLEMENTS } from "@/lib/data/mocks/settlements";
import { CURRENCY } from "@/lib/loads/constants";
import { fleetCarrier } from "@/lib/mocks/fleet-plan";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok, playScenario } from "@/lib/mocks/http";
import { queueExport } from "@/lib/mocks/load-exports";
import { carrierSettlements, feeOf, quickPayKeys, quickPays, settlementOf, shapedDetail, shapedRow, type SettlementView } from "@/lib/mocks/settlement-views";
import { SETTLEMENTS } from "@/lib/settlements/constants";
import type { MockResponse } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";
import { quickPayRequestSchema, quoteQuerySchema, remittanceRequestSchema, settlementQuerySchema } from "@/lib/validations/settlements";

const { messages } = MOCK_SETTLEMENTS;
const DATE_VALUE = "yyyy-MM-dd";
const iso = (instant: number) => new Date(instant).toISOString();
export const admin = (caller: MockCaller) => hasAnyRole(caller.user.roles, ["carrier.admin"]);

export const scoped = (caller: MockCaller, path: string, run: (carrier: string, views: SettlementView[], now: number) => MockResponse): MockResponse => {
    const carrier = fleetCarrier(caller);
    if (!carrier) return fail(HTTP_STATUS.forbidden, messages.forbidden, path);
    const now = new Date().getTime();
    return run(carrier, carrierSettlements(carrier, now), now);
};

const dayOf = (view: SettlementView, field: "expected" | "paid") => (field === "paid" ? (view.row.paidAt ? format(Date.parse(view.row.paidAt), DATE_VALUE) : null) : view.row.expectedDate);

export const listSettlements = withCaller(({ path }, _params, caller) => {
    const query = settlementQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    return scoped(caller, path, (_carrier, views) => {
        const { status, eligible, from, to, dateField = "expected", load, shipper, sort = "-expected", cursor, limit = SETTLEMENTS.pageSize } = query.data;
        const field = sort.replace("-", "") === "paid" ? "paid" : "expected";
        const direction = sort.startsWith("-") ? -1 : 1;
        const found = views
            .filter((view) => !status?.length || status.includes(view.row.status))
            .filter((view) => eligible !== "true" || view.row.quickPay.eligible)
            .filter((view) => {
                const day = dayOf(view, dateField);
                return (!from || (day !== null && day >= from)) && (!to || (day !== null && day <= to));
            })
            .filter((view) => !load || view.row.loadId.toLowerCase().includes(load.toLowerCase()))
            .filter((view) => !shipper || view.row.shipper.id === shipper)
            .sort((first, second) => direction * (dayOf(first, field) ?? "").localeCompare(dayOf(second, field) ?? "") || first.row.id.localeCompare(second.row.id));
        const start = cursor ? found.findIndex((view) => view.row.id === cursor) + 1 : 0;
        const page = found.slice(start, start + limit);
        const visible = admin(caller);
        return ok(HTTP_STATUS.ok, { items: page.map((view) => shapedRow(view.row, visible)), nextCursor: start + limit < found.length ? (page.at(-1)?.row.id ?? null) : null, total: found.length });
    });
});

export const findSettlement = withCaller(({ path }, { settlementId }, caller) =>
    scoped(caller, path, (_carrier, views) => {
        const view = views.find((candidate) => candidate.row.id === settlementId);
        return view ? ok(HTTP_STATUS.ok, shapedDetail(view, admin(caller))) : fail(HTTP_STATUS.notFound, messages.missing, path);
    }),
);

const selected = (views: readonly SettlementView[], ids: readonly string[]) => views.filter((view) => ids.includes(view.row.id));

const outage = (views: readonly SettlementView[], path: string) => (views.some((view) => view.load.id === MOCK_SETTLEMENTS.outageLoad) ? playScenario({ kind: "unavailable" }, path) : null);

export const quickPayQuote = withCaller(({ path }, _params, caller) => {
    const query = quoteQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    if (!admin(caller)) return fail(HTTP_STATUS.forbidden, messages.adminOnly, path);
    return scoped(caller, path, (_carrier, views, now) => {
        const chosen = selected(views, query.data.settlementIds);
        if (chosen.length === 0) return fail(HTTP_STATUS.notFound, messages.missing, path);
        const down = outage(chosen, path);
        if (down) return down;
        const items = chosen.map(({ row }) => {
            const gross = (row.grossCents ?? 0) - (row.deductionsCents ?? 0);
            const fee = row.quickPay.eligible ? feeOf(row.grossCents ?? 0) : 0;
            return { settlementId: row.id, loadId: row.loadId, eligible: row.quickPay.eligible, reason: row.quickPay.reason, grossCents: gross, feeCents: fee, netCents: row.quickPay.eligible ? gross - fee : 0 };
        });
        const eligible = items.filter((item) => item.eligible);
        const total = (key: "grossCents" | "feeCents" | "netCents") => eligible.reduce((sum, item) => sum + item[key], 0);
        const quote: QuickPayQuoteDto = {
            feePercent: MOCK_SETTLEMENTS.quickPayPercent,
            arrivesBy: iso(now + MOCK_SETTLEMENTS.arrivalHours * TIME_MS.hour),
            currency: CURRENCY,
            items,
            totals: { grossCents: total("grossCents"), feeCents: total("feeCents"), netCents: total("netCents") },
        };
        return ok(HTTP_STATUS.ok, quote);
    });
});

export const requestQuickPay = withCaller(({ path, body }, _params, caller) => {
    const input = quickPayRequestSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    if (!admin(caller)) return fail(HTTP_STATUS.forbidden, messages.adminOnly, path);
    const done = quickPayKeys().get(input.data.idempotencyKey);
    if (done) return ok(HTTP_STATUS.ok, done);
    return scoped(caller, path, (_carrier, views, now) => {
        const chosen = selected(views, input.data.settlementIds);
        const down = outage(chosen, path);
        if (down) return down;
        const arrivesBy = now + MOCK_SETTLEMENTS.arrivalHours * TIME_MS.hour;
        const outcome: QuickPayOutcomeDto = { requested: [], skipped: [] };
        chosen.forEach(({ row, load }) => {
            if (!row.quickPay.eligible) {
                outcome.skipped.push({ settlementId: row.id, loadId: row.loadId, reason: row.quickPay.reason ?? "processing" });
                return;
            }
            quickPays().set(load.id, { loadId: load.id, requestedAt: now, arrivesBy, feeCents: feeOf(row.grossCents ?? 0) });
            outcome.requested.push({ settlementId: row.id, loadId: row.loadId, netCents: settlementOf(load, now).row.netCents ?? 0, arrivesBy: iso(arrivesBy) });
        });
        quickPayKeys().set(input.data.idempotencyKey, outcome);
        return ok(HTTP_STATUS.ok, outcome);
    });
});

export const requestRemittances = withCaller(({ path, body }, _params, caller) => {
    const input = remittanceRequestSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    if (!admin(caller)) return fail(HTTP_STATUS.forbidden, messages.adminOnly, path);
    return scoped(caller, path, (_carrier, views, now) => {
        const loadIds = selected(views, input.data.settlementIds).map((view) => view.load.id);
        return loadIds.length > 0 ? queueExport(path, caller, "remittances", loadIds, now) : fail(HTTP_STATUS.notFound, messages.missing, path);
    });
});

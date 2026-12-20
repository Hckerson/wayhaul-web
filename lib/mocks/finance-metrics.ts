import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { MetricDto } from "@/lib/contract/schemas";
import { INVOICED_STATUSES } from "@/lib/billing/constants";
import { MOCK_FINANCE_MESSAGES } from "@/lib/data/mocks/finance";
import { MOCK_SERVICE } from "@/lib/data/mocks/metrics";
import { METRIC_PERIODS } from "@/lib/dashboard/constants";
import { AGING_BUCKETS } from "@/lib/finance/constants";
import { CURRENCY } from "@/lib/loads/constants";
import { forFinance } from "@/lib/mocks/finance-pods";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { invoiceOf } from "@/lib/mocks/invoice-store";
import { quickPays } from "@/lib/mocks/settlement-views";
import type { MockHandler } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";

const iso = (instant: number) => new Date(instant).toISOString();
const metric = (id: MetricDto["id"], unit: MetricDto["unit"], value: number | null, previous: number | null, sample: number): MetricDto => ({ id, unit, value, previous, sample, withheld: false });

const receivables = forFinance(({ path }) => {
    if (queryOf(path).period !== "now") return fail(HTTP_STATUS.badRequest, MOCK_FINANCE_MESSAGES.invalid, path);
    const now = new Date().getTime();
    const owed = [...freightStore().loads.values()]
        .filter((load) => INVOICED_STATUSES.includes(load.status))
        .map(invoiceOf)
        .filter((invoice) => invoice.status !== "paid" && invoice.balanceCents > 0);
    const late = (dueAt: string) => Math.floor((now - Date.parse(dueAt)) / TIME_MS.day);
    const metrics = AGING_BUCKETS.map(({ id, from, to }) => {
        const inside = owed.filter((invoice) => {
            const days = late(invoice.dueAt);
            return (from === null || days >= from) && (to === null || days <= to);
        });
        return metric(id, "cents", inside.reduce((sum, invoice) => sum + invoice.balanceCents, 0), null, inside.length);
    });
    return ok(HTTP_STATUS.ok, { scope: "receivables", period: "now", from: iso(now), to: iso(now), currency: CURRENCY, metrics: metrics.map((entry) => ({ ...entry, sample: owed.length })), checkedAt: iso(now) });
});

const quickPay = forFinance(({ path }) => {
    const period = METRIC_PERIODS.find((known) => known === queryOf(path).period) ?? "week";
    const now = new Date().getTime();
    const span = MOCK_SERVICE.periodDays[period] * TIME_MS.day;
    const requests = [...quickPays().values()];
    const within = (from: number, to: number) => requests.filter(({ requestedAt }) => requestedAt >= from && requestedAt < to);
    const figures = (picked: typeof requests) => ({
        quickPayCount: picked.length,
        quickPayFees: picked.length ? picked.reduce((sum, request) => sum + request.feeCents, 0) : null,
        timeToPay: picked.length ? picked.reduce((sum, request) => sum + (request.arrivesBy - request.requestedAt), 0) / picked.length / TIME_MS.hour : null,
    });
    const current = within(now - span, now);
    const values = figures(current);
    const before = figures(within(now - 2 * span, now - span));
    const metrics = [metric("quickPayCount", "count", values.quickPayCount, before.quickPayCount, current.length), metric("quickPayFees", "cents", values.quickPayFees, before.quickPayFees, current.length), metric("timeToPay", "hours", values.timeToPay, before.timeToPay, current.length)];
    return ok(HTTP_STATUS.ok, { scope: "quickPay", period, from: iso(now - span), to: iso(now), currency: CURRENCY, metrics, checkedAt: iso(now) });
});

export const FINANCE_METRICS: Partial<Record<string, MockHandler>> = { receivables, quickPay };

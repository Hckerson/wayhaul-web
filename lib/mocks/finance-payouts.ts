import { HTTP_STATUS } from "@/lib/constants";
import type { PayoutFailureDto } from "@/lib/contract/schemas";
import { MOCK_FINANCE_MESSAGES as messages, MOCK_PAYOUT_ACCOUNTS, MOCK_PROCESSOR_DOWN } from "@/lib/data/mocks/finance";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { FINANCE } from "@/lib/finance/constants";
import { CURRENCY } from "@/lib/loads/constants";
import { financeStore } from "@/lib/mocks/finance-store";
import { forFinance } from "@/lib/mocks/finance-pods";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { settlementIdOf, settlementOf } from "@/lib/mocks/settlement-views";
import type { MockPayoutFailure } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { financePageSchema, retryPayoutSchema } from "@/lib/validations/finance";
import { queryOf } from "@/lib/validations/freight";

const iso = (instant: number | null) => (instant === null ? null : new Date(instant).toISOString());
const RETRYABLE: ReadonlySet<PayoutFailureDto["reason"]> = new Set(["processorTimeout", "processorUnavailable"]);

const retryable = (failure: MockPayoutFailure) => failure.state === "failed" && (RETRYABLE.has(failure.reason) || failure.methodChangedAt !== null);

const toFailure = (failure: MockPayoutFailure, now: number): PayoutFailureDto | null => {
    const load = freightStore().loads.get(failure.loadId);
    if (!load?.carrier) return null;
    const view = settlementOf(load, now);
    return {
        settlementId: settlementIdOf(load.id),
        loadId: load.id,
        carrier: { id: load.carrier, name: MOCK_ORGANISATIONS[load.carrier]?.name ?? load.carrier },
        payee: MOCK_ORGANISATIONS[load.carrier]?.name ?? load.carrier,
        accountLast4: MOCK_PAYOUT_ACCOUNTS[load.carrier] ?? "0000",
        amountCents: view.row.netCents ?? 0,
        currency: CURRENCY,
        failedAt: new Date(failure.failedAt).toISOString(),
        code: failure.code,
        reason: failure.reason,
        state: failure.state,
        retryable: retryable(failure),
        methodChangedAt: iso(failure.methodChangedAt),
        awaitingSince: iso(failure.awaitingSince),
        retriedBy: failure.retriedBy,
    };
};

export const payoutFailures = forFinance(({ path }) => {
    const query = financePageSchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    const { cursor, limit = FINANCE.pageSize } = query.data;
    const now = new Date().getTime();
    const items = [...financeStore().payouts.values()]
        .filter((failure) => failure.state !== "retried")
        .sort((first, second) => first.failedAt - second.failedAt)
        .flatMap((failure) => toFailure(failure, now) ?? []);
    const start = cursor ? items.findIndex((item) => item.settlementId === cursor) + 1 : 0;
    const page = items.slice(start, start + limit);
    return ok(HTTP_STATUS.ok, { items: page, nextCursor: start + limit < items.length ? (page.at(-1)?.settlementId ?? null) : null, total: items.length, checkedAt: new Date(now).toISOString() });
});

export const retryPayout = forFinance(({ path, body }, { settlementId }, caller) => {
    const failure = [...financeStore().payouts.values()].find((candidate) => settlementIdOf(candidate.loadId) === settlementId);
    if (!failure) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const input = retryPayoutSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const now = new Date().getTime();
    const repeat = failure.keys.get(input.data.idempotencyKey);
    if (repeat) return ok(HTTP_STATUS.ok, repeat);
    if (failure.state === "retried") return fail(HTTP_STATUS.conflict, failure.retriedBy ? fillTemplate(messages.retried, { name: failure.retriedBy }) : messages.paid, path);
    if (failure.state === "awaitingProcessor") return fail(HTTP_STATUS.serviceUnavailable, messages.processorDown, path);
    if (!retryable(failure)) return fail(HTTP_STATUS.unprocessable, messages.notRetryable, path);
    if (MOCK_PROCESSOR_DOWN.includes(failure.loadId)) {
        Object.assign(failure, { state: "awaitingProcessor", awaitingSince: now, retriedBy: caller.user.name });
        return fail(HTTP_STATUS.serviceUnavailable, messages.processorDown, path);
    }
    Object.assign(failure, { state: "retried", retriedBy: caller.user.name });
    const answer = toFailure(failure, now);
    if (!answer) return fail(HTTP_STATUS.notFound, messages.missing, path);
    failure.keys.set(input.data.idempotencyKey, answer);
    return ok(HTTP_STATUS.ok, answer);
});

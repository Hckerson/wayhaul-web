import { TIME_MS } from "@/lib/constants";
import { MOCK_PAYOUT_FAILURES, MOCK_POD_REVIEWS } from "@/lib/data/mocks/finance";
import { MOCK_SETTLEMENTS } from "@/lib/data/mocks/settlements";
import { freightStore } from "@/lib/mocks/freight-store";
import type { MockPayoutFailure, MockPodReview } from "@/lib/types";

interface FinanceStore {
    reviews: Map<string, MockPodReview>;
    payouts: Map<string, MockPayoutFailure>;
}

const holder = globalThis as typeof globalThis & { haulrFinance?: FinanceStore };

const podDocumentOf = (loadId: string) => [...freightStore().documents.values()].find((document) => document.loadId === loadId && document.type === "pod")?.id ?? null;

const seed = (now: number): FinanceStore => {
    const reviews = new Map<string, MockPodReview>();
    MOCK_POD_REVIEWS.forEach(({ loadId, checks, signed, pages, submittedHoursAgo }) => {
        const documentId = podDocumentOf(loadId);
        if (documentId) reviews.set(`pdr_${loadId}`, { id: `pdr_${loadId}`, loadId, documentId, checks, signed, pages, submittedAt: now - submittedHoursAgo * TIME_MS.hour, version: 1, decided: null });
    });
    const failedHere = new Set(MOCK_PAYOUT_FAILURES.map(({ loadId }) => loadId));
    const legacy = Object.values(MOCK_SETTLEMENTS.failed).flatMap((loadIds) => loadIds ?? []).filter((loadId) => !failedHere.has(loadId));
    const payouts = new Map<string, MockPayoutFailure>();
    [...MOCK_PAYOUT_FAILURES, ...legacy.map((loadId) => ({ loadId, reason: "accountClosed" as const, code: "R02", failedHoursAgo: 24, methodChangedHoursAgo: null }))].forEach((failure) =>
        payouts.set(failure.loadId, {
            loadId: failure.loadId,
            reason: failure.reason,
            code: failure.code,
            failedAt: now - failure.failedHoursAgo * TIME_MS.hour,
            methodChangedAt: failure.methodChangedHoursAgo === null ? null : now - failure.methodChangedHoursAgo * TIME_MS.hour,
            state: "failed",
            awaitingSince: null,
            retriedBy: null,
            keys: new Map(),
        }),
    );
    return { reviews, payouts };
};

export const financeStore = () => (holder.haulrFinance ??= seed(new Date().getTime()));

export const payoutFailed = (loadId: string) => {
    const failure = financeStore().payouts.get(loadId);
    return failure !== undefined && failure.state !== "retried";
};

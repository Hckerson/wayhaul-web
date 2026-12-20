import type { PayoutFailureDto, PodReviewItemDto } from "@/lib/contract/schemas";
import type { POD_REJECT_REASONS } from "@/lib/finance/constants";

export type PodReviewCheck = PodReviewItemDto["checks"][number];

export type PodRejectReason = (typeof POD_REJECT_REASONS)[number];

export type PayoutFailureReason = PayoutFailureDto["reason"];

export type FinancePageQuery = {
    cursor?: string;
    limit?: number;
};

export interface MockPodReviewSeed {
    loadId: string;
    checks: readonly PodReviewCheck[];
    signed: boolean;
    pages: number;
    submittedHoursAgo: number;
}

export interface MockPodReview {
    id: string;
    loadId: string;
    documentId: string;
    checks: readonly PodReviewCheck[];
    signed: boolean;
    pages: number;
    submittedAt: number;
    version: number;
    decided: { decision: "verify" | "reject"; byName: string; at: number; key: string } | null;
}

export interface MockPayoutFailureSeed {
    loadId: string;
    reason: PayoutFailureReason;
    code: string;
    failedHoursAgo: number;
    methodChangedHoursAgo: number | null;
}

export interface MockPayoutFailure {
    loadId: string;
    reason: PayoutFailureReason;
    code: string;
    failedAt: number;
    methodChangedAt: number | null;
    state: PayoutFailureDto["state"];
    awaitingSince: number | null;
    retriedBy: string | null;
    keys: Map<string, PayoutFailureDto>;
}

import type { MockPayoutFailureSeed, MockPodReviewSeed } from "@/lib/types";

export const MOCK_POD_REVIEWS: readonly MockPodReviewSeed[] = [
    { loadId: "HL-2GL4YN7S", checks: ["signatureMissing"], signed: false, pages: 2, submittedHoursAgo: 30 },
    { loadId: "HL-QYB4KZFW", checks: ["pageMissing"], signed: true, pages: 1, submittedHoursAgo: 20 },
    { loadId: "HL-EZRL3JYE", checks: ["consigneeMismatch"], signed: true, pages: 2, submittedHoursAgo: 9 },
    { loadId: "HL-4285L2HX", checks: ["unreadable", "pieceCount"], signed: true, pages: 3, submittedHoursAgo: 3 },
];

export const MOCK_PAYOUT_FAILURES: readonly MockPayoutFailureSeed[] = [
    { loadId: "HL-5RT8VK3M", reason: "accountClosed", code: "R02", failedHoursAgo: 52, methodChangedHoursAgo: null },
    { loadId: "HL-XSB6M3JY", reason: "processorTimeout", code: "PX-504", failedHoursAgo: 14, methodChangedHoursAgo: null },
    { loadId: "HL-GLVP6M3J", reason: "processorUnavailable", code: "PX-503", failedHoursAgo: 6, methodChangedHoursAgo: null },
];

export const MOCK_PAYOUT_ACCOUNTS: Partial<Record<string, string>> = { ridgeway: "4417", blueMesa: "0932", granite: "7781" };

export const MOCK_PROCESSOR_DOWN: readonly string[] = ["HL-GLVP6M3J"];

export const MOCK_FINANCE_MESSAGES = {
    forbidden: "The finance dashboard is for finance staff",
    invalid: "Validation failed",
    missing: "Not found",
    decided: "{name} already {decision} this proof of delivery",
    stale: "This proof of delivery changed since you opened it",
    reason: "Choose a reason to reject",
    retried: "{name} already retried this payout",
    paid: "This payout already went through",
    notRetryable: "The bank account is closed. Retry once the carrier updates their payout method",
    processorDown: "The payment processor is unavailable. The retry will run when it recovers",
    detention: "Detention of {amount} waiting for finance approval",
} as const;

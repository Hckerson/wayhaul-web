import { routes } from "@/lib/contract/routes";
import { decidePod, podReviews } from "@/lib/mocks/finance-pods";
import { payoutFailures, retryPayout } from "@/lib/mocks/finance-payouts";
import { pathOf } from "@/lib/mocks/match-route";
import type { MockHandler } from "@/lib/types";

export const FINANCE_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.financePodReviews())}`]: podReviews,
    [`POST ${routes.financeDecidePod(":reviewId")}`]: decidePod,
    [`GET ${pathOf(routes.financePayoutFailures())}`]: payoutFailures,
    [`POST ${routes.financeRetryPayout(":settlementId")}`]: retryPayout,
};

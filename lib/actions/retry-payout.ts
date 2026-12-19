"use server";
import { routes } from "@/lib/contract/routes";
import { FINANCE_ROLES } from "@/lib/finance/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { payoutFailureEnvelopeSchema, retryPayoutSchema } from "@/lib/validations/finance";

export const retryPayout = withSessionAction(async (_context, settlementId: string, idempotencyKey: string) => {
    const parsed = retryPayoutSchema.safeParse({ idempotencyKey });
    return parsed.success && settlementId ? refusalMutation(routes.financeRetryPayout(pathSegment(settlementId)), parsed.data, payoutFailureEnvelopeSchema) : invalidInput();
}, FINANCE_ROLES);

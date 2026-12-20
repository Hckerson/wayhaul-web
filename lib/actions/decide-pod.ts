"use server";
import { routes } from "@/lib/contract/routes";
import type { DecidePodDto } from "@/lib/contract/schemas";
import { FINANCE_ROLES } from "@/lib/finance/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { decidePodSchema, podDecisionEnvelopeSchema } from "@/lib/validations/finance";

export const decidePod = withSessionAction(async (_context, reviewId: string, input: DecidePodDto) => {
    const parsed = decidePodSchema.safeParse(input);
    return parsed.success && reviewId ? refusalMutation(routes.financeDecidePod(pathSegment(reviewId)), parsed.data, podDecisionEnvelopeSchema) : invalidInput();
}, FINANCE_ROLES);

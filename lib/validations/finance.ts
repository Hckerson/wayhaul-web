import { z } from "zod";
import { decidePodDtoSchema, payoutFailureDtoSchema, payoutFailurePageDtoSchema, podDecisionDtoSchema, podReviewPageDtoSchema, retryPayoutDtoSchema } from "@/lib/contract/schemas";
import { FINANCE } from "@/lib/finance/constants";
import { enveloped } from "@/lib/validations/freight";

export const financePageSchema = z.object({
    cursor: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(FINANCE.pageMax).optional(),
});

const idempotencyKey = z.string().min(8).max(64);

export const decidePodSchema = decidePodDtoSchema
    .extend({ note: z.string().trim().max(FINANCE.noteMax).nullable().optional(), version: z.number().int().min(1), idempotencyKey })
    .refine(({ decision, reason }) => decision === "verify" || Boolean(reason), { path: ["reason"], message: "reason" });

export const retryPayoutSchema = retryPayoutDtoSchema.extend({ idempotencyKey });

export const podReviewPageEnvelopeSchema = enveloped(podReviewPageDtoSchema);
export const podDecisionEnvelopeSchema = enveloped(podDecisionDtoSchema);
export const payoutFailurePageEnvelopeSchema = enveloped(payoutFailurePageDtoSchema);
export const payoutFailureEnvelopeSchema = enveloped(payoutFailureDtoSchema);

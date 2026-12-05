import { z } from "zod";
import { attentionPageDtoSchema, loadWatchDtoSchema, loadWatchRequestDtoSchema, recommendationDismissalDtoSchema, settlementSummaryDtoSchema } from "@/lib/contract/schemas";
import { ATTENTION, ATTENTION_SCOPES } from "@/lib/attention/constants";
import { enveloped } from "@/lib/validations/freight";

export const attentionQuerySchema = z.object({
    scope: z.enum(ATTENTION_SCOPES),
    limit: z.coerce.number().int().min(1).max(ATTENTION.maxPage).optional(),
});

export const attentionEnvelopeSchema = enveloped(attentionPageDtoSchema);

export const settlementSummaryEnvelopeSchema = enveloped(settlementSummaryDtoSchema);

export const loadWatchRequestSchema = loadWatchRequestDtoSchema;

export const loadWatchEnvelopeSchema = enveloped(loadWatchDtoSchema);

export const dismissalEnvelopeSchema = enveloped(recommendationDismissalDtoSchema);

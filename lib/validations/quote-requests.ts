import { z } from "zod";
import {
    createQuoteRequestDtoSchema,
    declineQuoteRequestDtoSchema,
    laneEvidenceDtoSchema,
    priceQuoteRequestDtoSchema,
    quoteDeskItemDtoSchema,
    quoteDeskRequestDtoSchema,
    quoteRequestDtoSchema,
} from "@/lib/contract/schemas";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import { QUOTE_DESK, QUOTE_DUE, QUOTE_STATUSES } from "@/lib/ops/constants";
import { enveloped } from "@/lib/validations/freight";

const listOf = <T extends readonly [string, ...string[]]>(values: T) =>
    z
        .string()
        .transform((text) => text.split(",").filter(Boolean))
        .pipe(z.array(z.enum(values)));

export const quoteDeskQuerySchema = z.object({
    status: listOf(QUOTE_STATUSES).optional(),
    equipment: listOf(EQUIPMENT_TYPES).optional(),
    due: z.enum(QUOTE_DUE).optional(),
});

const text = z.string().trim().max(QUOTE_DESK.textMax);

export const createQuoteRequestSchema = createQuoteRequestDtoSchema.extend({ note: text.optional(), idempotencyKey: z.string().min(1) });

export const priceQuoteSchema = priceQuoteRequestDtoSchema.extend({
    shipperPriceCents: z.number().int().positive(),
    carrierPayCents: z.number().int().positive(),
    validityHours: z.number().int().positive(),
    accessorials: text.optional(),
    idempotencyKey: z.string().min(1),
});

export const declineQuoteSchema = declineQuoteRequestDtoSchema.extend({ message: text.min(1), idempotencyKey: z.string().min(1) });

export const quoteRequestsEnvelopeSchema = enveloped(z.array(quoteRequestDtoSchema));
export const quoteRequestEnvelopeSchema = enveloped(quoteRequestDtoSchema);
export const quoteQueueEnvelopeSchema = enveloped(z.array(quoteDeskItemDtoSchema));
export const quoteDeskRequestEnvelopeSchema = enveloped(quoteDeskRequestDtoSchema);
export const laneEvidenceEnvelopeSchema = enveloped(laneEvidenceDtoSchema);

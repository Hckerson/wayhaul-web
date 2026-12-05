import { z } from "zod";
import {
    quickPayOutcomeDtoSchema,
    quickPayQuoteDtoSchema,
    quickPayRequestDtoSchema,
    remittanceRequestDtoSchema,
    settlementDtoSchema,
    settlementPageDtoSchema,
} from "@/lib/contract/schemas";
import { SETTLEMENT_DATE_FIELDS, SETTLEMENT_SORTS, SETTLEMENT_STATUSES, SETTLEMENT_TABS, SETTLEMENTS } from "@/lib/settlements/constants";
import { enveloped } from "@/lib/validations/freight";

const id = z.string().trim().min(1).max(SETTLEMENTS.idMax);

const ids = (max: number) =>
    z
        .string()
        .transform((value) => value.split(",").filter(Boolean))
        .pipe(z.array(id).min(1).max(max));

const flag = z.enum(["true", "false"]);

export const settlementQuerySchema = z
    .object({
        status: z
            .string()
            .transform((value) => value.split(",").filter(Boolean))
            .pipe(z.array(z.enum(SETTLEMENT_STATUSES)))
            .optional(),
        eligible: flag.optional(),
        from: z.iso.date().optional(),
        to: z.iso.date().optional(),
        dateField: z.enum(SETTLEMENT_DATE_FIELDS).optional(),
        load: id.optional(),
        shipper: id.optional(),
        sort: z.enum(SETTLEMENT_SORTS).optional(),
        cursor: z.string().optional(),
        limit: z.coerce.number().int().min(1).max(SETTLEMENTS.maxPage).optional(),
    })
    .refine(({ from, to }) => !from || !to || from <= to);

export const quoteQuerySchema = z.object({ settlementIds: ids(SETTLEMENTS.quickPayMax) });

export const quickPayRequestSchema = quickPayRequestDtoSchema.extend({
    settlementIds: z.array(id).min(1).max(SETTLEMENTS.quickPayMax),
    idempotencyKey: id,
});

export const remittanceRequestSchema = remittanceRequestDtoSchema.extend({ settlementIds: z.array(id).min(1).max(SETTLEMENTS.remittanceMax) });

export const settlementParamSchema = z.object({
    status: z.enum(SETTLEMENT_STATUSES),
    eligible: z.literal("true"),
    from: z.iso.date(),
    to: z.iso.date(),
    dateField: z.enum(SETTLEMENT_DATE_FIELDS),
    load: id,
    shipper: id,
    sort: z.enum(SETTLEMENT_SORTS),
});

export const settlementFiltersSchema = z.object({
    tab: z.enum(SETTLEMENT_TABS),
    eligible: z.boolean(),
    from: z.iso.date().nullable(),
    to: z.iso.date().nullable(),
    dateField: z.enum(SETTLEMENT_DATE_FIELDS),
    load: z.string(),
    shipper: z.string().nullable(),
    sort: z.enum(SETTLEMENT_SORTS).nullable(),
});

export const settlementPageEnvelopeSchema = enveloped(settlementPageDtoSchema);

export const settlementEnvelopeSchema = enveloped(settlementDtoSchema);

export const quickPayQuoteEnvelopeSchema = enveloped(quickPayQuoteDtoSchema);

export const quickPayOutcomeEnvelopeSchema = enveloped(quickPayOutcomeDtoSchema);

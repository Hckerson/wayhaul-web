import { z } from "zod";
import { coverageRiskPageDtoSchema, exceptionSummaryDtoSchema, retenderDtoSchema, retenderResultDtoSchema, trackingHealthDtoSchema } from "@/lib/contract/schemas";
import { OPS_DASHBOARD } from "@/lib/ops/constants";
import { enveloped } from "@/lib/validations/freight";

export const coverageQuerySchema = z.object({
    cursor: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(OPS_DASHBOARD.pageMax).optional(),
});

export const retenderSchema = retenderDtoSchema.extend({
    loadIds: z.array(z.string().min(1)).min(1).max(OPS_DASHBOARD.retenderMax),
    idempotencyKey: z.string().min(8).max(64),
});

export const exceptionSummaryEnvelopeSchema = enveloped(exceptionSummaryDtoSchema);
export const coverageRiskEnvelopeSchema = enveloped(coverageRiskPageDtoSchema);
export const retenderEnvelopeSchema = enveloped(retenderResultDtoSchema);
export const trackingHealthEnvelopeSchema = enveloped(trackingHealthDtoSchema);

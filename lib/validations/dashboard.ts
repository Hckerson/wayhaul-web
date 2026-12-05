import { z } from "zod";
import { metricSetDtoSchema, onboardingDtoSchema } from "@/lib/contract/schemas";
import { METRIC_PERIODS } from "@/lib/dashboard/constants";
import { enveloped } from "@/lib/validations/freight";

export const metricsQuerySchema = z.object({ scope: z.literal("shipper"), period: z.enum(METRIC_PERIODS) });

export const metricSetEnvelopeSchema = enveloped(metricSetDtoSchema);
export const onboardingEnvelopeSchema = enveloped(onboardingDtoSchema);

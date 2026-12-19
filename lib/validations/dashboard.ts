import { z } from "zod";
import { metricSetDtoSchema, onboardingDtoSchema } from "@/lib/contract/schemas";
import { METRIC_PERIODS } from "@/lib/dashboard/constants";
import { QUICK_PAY_PERIODS, RECEIVABLE_PERIODS } from "@/lib/finance/constants";
import { AGENT_METRIC_PERIODS } from "@/lib/ops/constants";
import { enveloped } from "@/lib/validations/freight";

export const metricsQuerySchema = z.discriminatedUnion("scope", [
    z.object({ scope: z.literal("shipper"), period: z.enum(METRIC_PERIODS) }),
    z.object({ scope: z.literal("agent"), period: z.enum(AGENT_METRIC_PERIODS) }),
    z.object({ scope: z.literal("receivables"), period: z.enum(RECEIVABLE_PERIODS) }),
    z.object({ scope: z.literal("quickPay"), period: z.enum(QUICK_PAY_PERIODS) }),
]);

export const metricSetEnvelopeSchema = enveloped(metricSetDtoSchema);
export const onboardingEnvelopeSchema = enveloped(onboardingDtoSchema);

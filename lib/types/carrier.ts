import type { z } from "zod";
import type { CARRIER_LOAD_STAGES } from "@/lib/carrier/loads";
import type { carrierLoadFiltersSchema, carrierLoadParamSchema } from "@/lib/validations/carrier-loads";

export type CarrierLoadStage = (typeof CARRIER_LOAD_STAGES)[number];

export type CarrierLoadFilters = z.infer<typeof carrierLoadFiltersSchema>;

export type CarrierLoadParam = keyof z.infer<typeof carrierLoadParamSchema>;

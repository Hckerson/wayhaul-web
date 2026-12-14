import { CARRIER_STEPS } from "@/lib/carrier-onboarding/constants";
import { ONBOARDING } from "@/lib/onboarding/constants";
import type { CarrierStepId } from "@/lib/types";
import { carrierQuerySchema } from "@/lib/validations/carrier-onboarding";

type SearchParams = Record<string, string | string[] | undefined>;

const valueOf = (raw: SearchParams, key: string) => {
    const value = raw[key];
    return typeof value === "string" ? value : null;
};

const isCarrierStep = (value: string | null): value is CarrierStepId => CARRIER_STEPS.some((step) => step === value);

export const parseCarrierSearch = (raw: SearchParams) => {
    const step = valueOf(raw, ONBOARDING.stepParam);
    const org = carrierQuerySchema.shape.org.safeParse(valueOf(raw, ONBOARDING.orgParam) ?? undefined);
    return { step: isCarrierStep(step) ? step : null, org: org.success ? (org.data ?? null) : null };
};

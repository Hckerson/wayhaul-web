import { ONBOARDING } from "@/lib/onboarding/constants";
import { isStep } from "@/lib/onboarding/view";
import { onboardingQuerySchema } from "@/lib/validations/onboarding";

type SearchParams = Record<string, string | string[] | undefined>;

const valueOf = (raw: SearchParams, key: string) => {
    const value = raw[key];
    return typeof value === "string" ? value : null;
};

export const parseOnboardingSearch = (raw: SearchParams) => {
    const step = valueOf(raw, ONBOARDING.stepParam);
    const org = onboardingQuerySchema.shape.org.safeParse(valueOf(raw, ONBOARDING.orgParam) ?? undefined);
    return {
        step: isStep(step) ? step : null,
        org: org.success ? (org.data ?? null) : null,
    };
};

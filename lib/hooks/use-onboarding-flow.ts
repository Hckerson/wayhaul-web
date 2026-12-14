import { useEffect } from "react";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { useShipperOnboarding } from "@/lib/hooks/use-onboarding";
import { useStepFlow } from "@/lib/hooks/use-step-flow";
import { ONBOARDING_STEPS } from "@/lib/onboarding/constants";
import { clearDraft } from "@/lib/onboarding/draft";
import type { OnboardingStepId } from "@/lib/types";

export function useOnboardingFlow(initialStep: OnboardingStepId | null, org: string | null) {
    const flow = useStepFlow(useShipperOnboarding(org), ONBOARDING_STEPS, ONBOARDING_COPY, initialStep, org);
    const { finished, data } = flow;

    useEffect(() => {
        if (finished && data) clearDraft(data.organisation.id);
    }, [finished, data]);

    return flow;
}

export type OnboardingFlow = ReturnType<typeof useOnboardingFlow>;

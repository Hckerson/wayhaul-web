import { CARRIER_STEPS } from "@/lib/carrier-onboarding/constants";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import { useCarrierOnboarding } from "@/lib/hooks/use-carrier-onboarding";
import { useStepFlow } from "@/lib/hooks/use-step-flow";
import type { CarrierStepId } from "@/lib/types";

export const useCarrierFlow = (initialStep: CarrierStepId | null, org: string | null) => useStepFlow(useCarrierOnboarding(org), CARRIER_STEPS, CARRIER_COPY, initialStep, org);

export type CarrierFlow = ReturnType<typeof useCarrierFlow>;

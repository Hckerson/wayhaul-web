import { routes } from "@/lib/contract/routes";
import { carrierCompliance, lookupAuthority, readCarrierOnboarding, resubmitCompliance, submitCarrier } from "@/lib/mocks/carrier-onboarding";
import { attachPayout, createPayoutSession, saveAuthority, saveCarrierCompany, saveDocuments, savePayout, signAgreement } from "@/lib/mocks/carrier-onboarding-saves";
import { pathOf } from "@/lib/mocks/match-route";
import type { MockHandler } from "@/lib/types";

export const CARRIER_ONBOARDING_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.carrierOnboardingFind())}`]: readCarrierOnboarding,
    [`POST ${routes.carrierOnboardingSaveAuthority()}`]: saveAuthority,
    [`POST ${routes.carrierOnboardingSaveCompany()}`]: saveCarrierCompany,
    [`POST ${routes.carrierOnboardingSignAgreement()}`]: signAgreement,
    [`POST ${routes.carrierOnboardingSaveDocuments()}`]: saveDocuments,
    [`POST ${routes.carrierOnboardingSavePayout()}`]: savePayout,
    [`POST ${routes.carrierOnboardingSubmit()}`]: submitCarrier,
    [`GET ${pathOf(routes.complianceLookupAuthority({ usdot: "", mc: "" }))}`]: lookupAuthority,
    [`GET ${pathOf(routes.complianceStatus())}`]: carrierCompliance,
    [`POST ${routes.complianceResubmit()}`]: resubmitCompliance,
    [`POST ${routes.payoutMethodsCreateSetup()}`]: createPayoutSession,
    [`POST ${routes.payoutMethodsAttach()}`]: attachPayout,
};

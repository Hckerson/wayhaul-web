import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { attachPaymentMethod, createSetupSession, inviteMember } from "@/lib/mocks/onboarding-extras";
import { applyCredit, readShipperOnboarding, saveBilling, saveCompany, saveTeam } from "@/lib/mocks/shipper-onboarding";
import type { MockHandler } from "@/lib/types";

export const ONBOARDING_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.onboardingShipper())}`]: readShipperOnboarding,
    [`POST ${routes.onboardingSaveCompany()}`]: saveCompany,
    [`POST ${routes.onboardingSaveBilling()}`]: saveBilling,
    [`POST ${routes.onboardingApplyCredit()}`]: applyCredit,
    [`POST ${routes.onboardingSaveTeam()}`]: saveTeam,
    [`POST ${routes.teamInviteMember()}`]: inviteMember,
    [`POST ${routes.paymentMethodsCreateSetup()}`]: createSetupSession,
    [`POST ${routes.paymentMethodsAttach()}`]: attachPaymentMethod,
};

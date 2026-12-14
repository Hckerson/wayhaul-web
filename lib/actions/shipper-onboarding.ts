"use server";
import { routes } from "@/lib/contract/routes";
import type { AttachPaymentMethodDto, CreditApplicationInputDto, InviteMemberDto, OnboardingTeamInputDto, SetupSessionInputDto, ShipperBillingInputDto, ShipperCompanyInputDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import {
    attachMethodSchema,
    billingInputSchema,
    companyInputSchema,
    creditInputSchema,
    inviteMemberSchema,
    memberInvitationEnvelopeSchema,
    paymentMethodEnvelopeSchema,
    setupSessionEnvelopeSchema,
    setupSessionInputSchema,
    shipperOnboardingEnvelopeSchema,
    teamInputSchema,
} from "@/lib/validations/onboarding";

export const saveCompanyStep = withSessionAction(async (_context, input: ShipperCompanyInputDto) => {
    const parsed = companyInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.onboardingSaveCompany(), parsed.data, shipperOnboardingEnvelopeSchema) : invalidInput();
});

export const saveBillingStep = withSessionAction(async (_context, input: ShipperBillingInputDto) => {
    const parsed = billingInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.onboardingSaveBilling(), parsed.data, shipperOnboardingEnvelopeSchema) : invalidInput();
});

export const applyForCredit = withSessionAction(async (_context, input: CreditApplicationInputDto) => {
    const parsed = creditInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.onboardingApplyCredit(), parsed.data, shipperOnboardingEnvelopeSchema) : invalidInput();
});

export const saveTeamStep = withSessionAction(async (_context, input: OnboardingTeamInputDto) => {
    const parsed = teamInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.onboardingSaveTeam(), parsed.data, shipperOnboardingEnvelopeSchema) : invalidInput();
});

export const inviteMember = withSessionAction(async (_context, input: InviteMemberDto) => {
    const parsed = inviteMemberSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.teamInviteMember(), parsed.data, memberInvitationEnvelopeSchema) : invalidInput();
});

export const openSetupSession = withSessionAction(async (_context, input: SetupSessionInputDto) => {
    const parsed = setupSessionInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.paymentMethodsCreateSetup(), parsed.data, setupSessionEnvelopeSchema) : invalidInput();
});

export const attachPaymentMethod = withSessionAction(async (_context, input: AttachPaymentMethodDto) => {
    const parsed = attachMethodSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.paymentMethodsAttach(), parsed.data, paymentMethodEnvelopeSchema) : invalidInput();
});

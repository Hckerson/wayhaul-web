import { z } from "zod";
import {
    attachPaymentMethodDtoSchema,
    creditApplicationInputDtoSchema,
    inviteMemberDtoSchema,
    memberInvitationSentDtoSchema,
    onboardingAddressDtoSchema,
    onboardingContactDtoSchema,
    onboardingTeamInputDtoSchema,
    paymentMethodDtoSchema,
    setupSessionDtoSchema,
    setupSessionInputDtoSchema,
    shipperBillingInputDtoSchema,
    shipperCompanyInputDtoSchema,
    shipperOnboardingDtoSchema,
} from "@/lib/contract/schemas";
import { MEMBER_ROLES, ONBOARDING } from "@/lib/onboarding/constants";
import { enveloped } from "@/lib/validations/freight";

const text = (max: number) => z.string().trim().min(1).max(max);

export const onboardingAddressSchema = onboardingAddressDtoSchema.extend({
    line1: text(120),
    city: text(80),
    region: z.string().trim().regex(ONBOARDING.regionPattern),
    postalCode: z.string().trim().regex(ONBOARDING.postalPattern),
});

export const onboardingContactSchema = onboardingContactDtoSchema.extend({
    name: text(80),
    email: z.email().max(254),
    phone: z.string().trim().max(32).nullable(),
});

export const companyInputSchema = shipperCompanyInputDtoSchema.extend({
    legalName: text(160),
    address: onboardingAddressSchema,
    taxId: z.string().trim().regex(ONBOARDING.taxIdPattern),
    lanes: z.array(text(80)).max(ONBOARDING.maxLanes),
    equipment: shipperCompanyInputDtoSchema.shape.equipment.min(1),
});

export const billingInputSchema = shipperBillingInputDtoSchema.extend({
    contacts: z.array(onboardingContactSchema).min(1).max(ONBOARDING.maxContacts),
});

export const creditInputSchema = creditApplicationInputDtoSchema.extend({
    yearsInBusiness: z.number().int().min(0).max(ONBOARDING.maxYears),
    bankName: text(120),
    consent: z.literal(true),
});

export const teamInputSchema = onboardingTeamInputDtoSchema;
export const inviteMemberSchema = inviteMemberDtoSchema.extend({
    email: z.email().max(254),
    role: z.enum(MEMBER_ROLES),
});
export const setupSessionInputSchema = setupSessionInputDtoSchema.extend({
    methodTypes: setupSessionInputDtoSchema.shape.methodTypes.min(1),
});
export const attachMethodSchema = attachPaymentMethodDtoSchema.extend({
    setupId: text(120),
    processorMethodId: text(120),
});
export const onboardingQuerySchema = z.object({
    org: z.string().trim().min(1).max(64).optional(),
});

export const shipperOnboardingEnvelopeSchema = enveloped(shipperOnboardingDtoSchema);
export const memberInvitationEnvelopeSchema = enveloped(memberInvitationSentDtoSchema);
export const setupSessionEnvelopeSchema = enveloped(setupSessionDtoSchema);
export const paymentMethodEnvelopeSchema = enveloped(paymentMethodDtoSchema);

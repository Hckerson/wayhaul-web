"use server";
import { actionFailure, backendPost, readJson } from "@/lib/api-server";
import { routes } from "@/lib/contract/routes";
import type { AgreementSignInputDto, AttachPaymentMethodDto, CarrierAuthorityInputDto, CarrierCompanyInputDto, OnboardingVersionDto, PayoutInputDto, SetupSessionInputDto } from "@/lib/contract/schemas";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import { contractFailure, invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import {
    agreementSignSchema,
    authorityInputSchema,
    carrierCompanyInputSchema,
    carrierOnboardingEnvelopeSchema,
    complianceEnvelopeSchema,
    payoutInputSchema,
    versionInputSchema,
} from "@/lib/validations/carrier-onboarding";
import { attachMethodSchema, paymentMethodEnvelopeSchema, setupSessionEnvelopeSchema, setupSessionInputSchema } from "@/lib/validations/onboarding";
import { reauthDetailsSchema } from "@/lib/validations/profile";

const draft = carrierOnboardingEnvelopeSchema;

export const saveCarrierAuthority = withSessionAction(async (_context, input: CarrierAuthorityInputDto) => {
    const parsed = authorityInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.carrierOnboardingSaveAuthority(), parsed.data, draft) : invalidInput();
});

export const saveCarrierCompany = withSessionAction(async (_context, input: CarrierCompanyInputDto) => {
    const parsed = carrierCompanyInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.carrierOnboardingSaveCompany(), parsed.data, draft) : invalidInput();
});

export const signCarrierAgreement = withSessionAction(async (_context, input: AgreementSignInputDto) => {
    const parsed = agreementSignSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.carrierOnboardingSignAgreement(), parsed.data, draft) : invalidInput();
});

export const saveCarrierDocuments = withSessionAction(async (_context, input: OnboardingVersionDto) => {
    const parsed = versionInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.carrierOnboardingSaveDocuments(), parsed.data, draft) : invalidInput();
});

export const saveCarrierPayout = withSessionAction(async (_context, input: PayoutInputDto) => {
    const parsed = payoutInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.carrierOnboardingSavePayout(), parsed.data, draft) : invalidInput();
});

export const submitCarrierOnboarding = withSessionAction(async (_context, input: OnboardingVersionDto) => {
    const parsed = versionInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.carrierOnboardingSubmit(), parsed.data, draft) : invalidInput();
});

export const resubmitCompliance = withSessionAction(async (_context, input: OnboardingVersionDto) => {
    const parsed = versionInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.complianceResubmit(), parsed.data, complianceEnvelopeSchema) : invalidInput();
});

export const openPayoutSession = withSessionAction(async (_context, input: SetupSessionInputDto) => {
    const parsed = setupSessionInputSchema.safeParse(input);
    if (!parsed.success) return invalidInput();
    const upstream = await backendPost(routes.payoutMethodsCreateSetup(), parsed.data);
    const body = await readJson(upstream);
    if (!upstream.ok) {
        const details = reauthDetailsSchema.safeParse(body);
        return { ...actionFailure(upstream), ...(details.success && details.data.reason === REAUTH_REQUIRED ? { message: REAUTH_REQUIRED } : {}) };
    }
    const envelope = setupSessionEnvelopeSchema.safeParse(body);
    return envelope.success ? { ok: true as const, data: envelope.data.data } : contractFailure();
});

export const attachPayoutMethod = withSessionAction(async (_context, input: AttachPaymentMethodDto) => {
    const parsed = attachMethodSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.payoutMethodsAttach(), parsed.data, paymentMethodEnvelopeSchema) : invalidInput();
});

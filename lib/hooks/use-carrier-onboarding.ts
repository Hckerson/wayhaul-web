import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    attachPayoutMethod,
    openPayoutSession,
    resubmitCompliance,
    saveCarrierAuthority,
    saveCarrierCompany,
    saveCarrierDocuments,
    saveCarrierPayout,
    signCarrierAgreement,
    submitCarrierOnboarding,
} from "@/lib/actions/carrier-onboarding";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { CARRIER_ONBOARDING } from "@/lib/carrier-onboarding/constants";
import { complianceKeys } from "@/lib/hooks/use-compliance";
import type { ProcessorSetup } from "@/lib/types";
import type { AttachPaymentMethodDto, AgreementSignInputDto, CarrierAuthorityInputDto, CarrierCompanyInputDto, CarrierOnboardingDto, OnboardingVersionDto, PayoutInputDto } from "@/lib/contract/schemas";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { authorityEnvelopeSchema, carrierOnboardingEnvelopeSchema, complianceEnvelopeSchema } from "@/lib/validations/carrier-onboarding";

export const carrierOnboardingKeys = {
    draft: (org: string | null) => ["organization", "onboarding", "carrier", org ?? "own"] as const,
};

export const useCarrierOnboarding = (org: string | null) =>
    useQuery({
        queryKey: carrierOnboardingKeys.draft(org),
        queryFn: async ({ signal }) => carrierOnboardingEnvelopeSchema.parse(await local.get(apiRoutes.carrierOnboarding(org ? { org } : undefined), { signal })).data,
        refetchOnWindowFocus: true,
        ...READ_RETRY,
    });

export const useComplianceStatus = (enabled = true) =>
    useQuery({
        queryKey: complianceKeys.status(),
        queryFn: async ({ signal }) => complianceEnvelopeSchema.parse(await local.get(apiRoutes.complianceStatus(), { signal })).data,
        enabled,
        refetchOnWindowFocus: true,
        staleTime: CARRIER_ONBOARDING.statusRefreshMs,
        ...READ_RETRY,
    });

export const useAuthorityLookup = () => useMutation({ mutationFn: async (query: { usdot: string; mc: string }) => authorityEnvelopeSchema.parse(await local.get(apiRoutes.authorityLookup(query))).data });

export const useCarrierSteps = () => {
    const client = useQueryClient();
    const store = (data: CarrierOnboardingDto) => {
        client.setQueryData(carrierOnboardingKeys.draft(null), data);
        client.setQueryData(complianceKeys.status(), data.compliance);
    };
    const authority = useMutation({ mutationFn: async (input: CarrierAuthorityInputDto) => unwrap(await saveCarrierAuthority(input)), onSuccess: store });
    const company = useMutation({ mutationFn: async (input: CarrierCompanyInputDto) => unwrap(await saveCarrierCompany(input)), onSuccess: store });
    const agreement = useMutation({ mutationFn: async (input: AgreementSignInputDto) => unwrap(await signCarrierAgreement(input)), onSuccess: store });
    const documents = useMutation({ mutationFn: async (input: OnboardingVersionDto) => unwrap(await saveCarrierDocuments(input)), onSuccess: store });
    const payout = useMutation({ mutationFn: async (input: PayoutInputDto) => unwrap(await saveCarrierPayout(input)), onSuccess: store });
    const submit = useMutation({ mutationFn: async (input: OnboardingVersionDto) => unwrap(await submitCarrierOnboarding(input)), onSuccess: store });
    const resubmit = useMutation({
        mutationFn: async (input: OnboardingVersionDto) => unwrap(await resubmitCompliance(input)),
        onSuccess: () => client.invalidateQueries({ queryKey: carrierOnboardingKeys.draft(null) }),
    });
    return { authority, company, agreement, documents, payout, submit, resubmit };
};

export const usePayoutSetup = (): ProcessorSetup => ({
    open: useMutation({ mutationFn: async () => unwrap(await openPayoutSession({ methodTypes: ["ach"] })) }),
    attach: useMutation({ mutationFn: async (input: AttachPaymentMethodDto) => unwrap(await attachPayoutMethod(input)) }),
});

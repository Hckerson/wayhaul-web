import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addClaimEvidence } from "@/lib/actions/add-claim-evidence";
import { createClaim } from "@/lib/actions/create-claim";
import { decideClaim } from "@/lib/actions/decide-claim";
import { resolveClaim } from "@/lib/actions/resolve-claim";
import { respondToClaim } from "@/lib/actions/respond-to-claim";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { CLAIMS } from "@/lib/claims/constants";
import type { AddClaimEvidenceDto, ClaimDto, CreateClaimDto, DecideClaimDto, ResolveClaimDto, RespondToClaimDto } from "@/lib/contract/schemas";
import { documentKeys } from "@/lib/hooks/use-documents";
import { invoiceKeys } from "@/lib/hooks/use-invoice";
import { timelineKeys } from "@/lib/hooks/use-load-timeline";
import { loadKeys } from "@/lib/hooks/use-loads";
import { settlementKeys } from "@/lib/hooks/use-settlements";
import type { ClaimQuery } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { claimEligibilityEnvelopeSchema, claimEnvelopeSchema, claimListEnvelopeSchema } from "@/lib/validations/claims";

export const claimKeys = {
    all: ["claims"] as const,
    list: (query: ClaimQuery) => ["claims", "list", query] as const,
    detail: (claimId: string) => ["claims", "detail", claimId] as const,
    eligibility: (loadId: string) => ["claims", "eligibility", loadId] as const,
};

const fresh = { refetchOnWindowFocus: true, refetchInterval: CLAIMS.refreshMs, refetchIntervalInBackground: false, ...READ_RETRY } as const;

export const useClaims = (query: ClaimQuery, enabled = true) =>
    useQuery({
        queryKey: claimKeys.list(query),
        queryFn: async ({ signal }) => claimListEnvelopeSchema.parse(await local.get(apiRoutes.claims(query), { signal })).data,
        placeholderData: keepPreviousData,
        enabled,
        ...fresh,
    });

export const useClaim = (claimId: string) =>
    useQuery({
        queryKey: claimKeys.detail(claimId),
        queryFn: async ({ signal }) => claimEnvelopeSchema.parse(await local.get(apiRoutes.claim(claimId), { signal })).data,
        ...fresh,
    });

export const useClaimEligibility = (loadId: string | null) =>
    useQuery({
        queryKey: claimKeys.eligibility(loadId ?? ""),
        queryFn: async ({ signal }) => claimEligibilityEnvelopeSchema.parse(await local.get(apiRoutes.claimEligibility(loadId ?? ""), { signal })).data,
        enabled: Boolean(loadId),
        ...READ_RETRY,
    });

const useSettle = () => {
    const client = useQueryClient();
    return (claim: Pick<ClaimDto, "loadId"> | null) => {
        void client.invalidateQueries({ queryKey: claimKeys.all });
        void client.invalidateQueries({ queryKey: invoiceKeys.all });
        void client.invalidateQueries({ queryKey: settlementKeys.all });
        void client.invalidateQueries({ queryKey: loadKeys.all });
        if (claim) {
            void client.invalidateQueries({ queryKey: documentKeys.list(claim.loadId) });
            void client.invalidateQueries({ queryKey: timelineKeys.load(claim.loadId) });
        }
    };
};

export const useCreateClaim = () => {
    const settle = useSettle();
    return useMutation({ mutationFn: async (input: CreateClaimDto) => unwrap(await createClaim(input)), onSettled: (claim) => settle(claim ?? null) });
};

export const useClaimActions = (claimId: string) => {
    const client = useQueryClient();
    const settle = useSettle();
    const onSuccess = (claim: ClaimDto) => client.setQueryData(claimKeys.detail(claimId), claim);
    const onSettled = (claim: ClaimDto | undefined) => settle(claim ?? null);
    return {
        respond: useMutation({ mutationFn: async (input: RespondToClaimDto) => unwrap(await respondToClaim(claimId, input)), onSuccess, onSettled }),
        evidence: useMutation({ mutationFn: async (input: AddClaimEvidenceDto) => unwrap(await addClaimEvidence(claimId, input)), onSuccess, onSettled }),
        resolve: useMutation({ mutationFn: async (input: ResolveClaimDto) => unwrap(await resolveClaim(claimId, input)), onSuccess, onSettled }),
        decide: useMutation({ mutationFn: async (input: DecideClaimDto) => unwrap(await decideClaim(claimId, input)), onSuccess, onSettled }),
    };
};

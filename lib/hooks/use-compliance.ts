import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { decideCarrierVetting, refreshVettingSource, reviewVettingSignal } from "@/lib/actions/compliance";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { VETTING } from "@/lib/compliance/constants";
import type { CarrierVettingDto, VettingDecisionInputDto, VettingSignalReviewInputDto } from "@/lib/contract/schemas";
import { auditKeys } from "@/lib/hooks/use-admin";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { carrierVettingEnvelopeSchema } from "@/lib/validations/compliance";

export const complianceKeys = {
    status: (org: string | null = null) => ["compliance", "status", org ?? "own"] as const,
    vetting: (carrierId: string) => ["compliance", "vetting", carrierId] as const,
    queue: () => ["compliance", "queue"] as const,
};

export const useCarrierVetting = (carrierId: string) =>
    useQuery({
        queryKey: complianceKeys.vetting(carrierId),
        queryFn: async ({ signal }) => carrierVettingEnvelopeSchema.parse(await local.get(apiRoutes.carrierVetting(carrierId), { signal })).data,
        staleTime: VETTING.staleMs,
        refetchOnWindowFocus: false,
        ...READ_RETRY,
    });

export const useVettingDecision = (carrierId: string) => {
    const client = useQueryClient();
    const store = (data: CarrierVettingDto) => {
        client.setQueryData(complianceKeys.vetting(carrierId), data);
        void client.invalidateQueries({ queryKey: complianceKeys.queue() });
        void client.invalidateQueries({ queryKey: auditKeys.all() });
    };
    const refresh = useMutation({ mutationFn: async () => unwrap(await refreshVettingSource(carrierId)), onSuccess: store });
    const review = useMutation({ mutationFn: async ({ signalId, input }: { signalId: string; input: VettingSignalReviewInputDto }) => unwrap(await reviewVettingSignal(carrierId, signalId, input)), onSuccess: store });
    const decide = useMutation({ mutationFn: async (input: VettingDecisionInputDto) => unwrap(await decideCarrierVetting(carrierId, input)), onSuccess: store });
    const reload = () => client.invalidateQueries({ queryKey: complianceKeys.vetting(carrierId) });
    return { refresh, review, decide, reload };
};

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { acceptAmendment } from "@/lib/actions/accept-amendment";
import { declineAmendment } from "@/lib/actions/decline-amendment";
import { transitionLoad } from "@/lib/actions/transition-load";
import { updateStopInstructions } from "@/lib/actions/update-stop-instructions";
import { withdrawAmendment } from "@/lib/actions/withdraw-amendment";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { AcceptAmendmentDto, AmendmentDto, DeclineAmendmentDto, LoadDto, LoadTransitionDto, StopInstructionsDto, WithdrawAmendmentDto } from "@/lib/contract/schemas";
import { attentionKeys } from "@/lib/hooks/use-attention";
import { timelineKeys } from "@/lib/hooks/use-load-timeline";
import { AMENDMENT_POLL_MS, REFRESH_MS } from "@/lib/loads/constants";
import { amendmentEnvelopeSchema, amendmentsEnvelopeSchema } from "@/lib/validations/amendments";
import type { LoadListParams } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import {
    loadCancellationEnvelopeSchema,
    loadCountsEnvelopeSchema,
    loadEnvelopeSchema,
    loadPageEnvelopeSchema,
} from "@/lib/validations/freight";

export const loadKeys = {
    all: ["loads"] as const,
    lists: () => ["loads", "list"] as const,
    list: (params: LoadListParams) => ["loads", "list", params] as const,
    detail: (loadId: string) => ["loads", "detail", loadId] as const,
    cancellation: (loadId: string) => ["loads", "cancellation", loadId] as const,
    counts: () => ["loads", "counts"] as const,
};

export const useLoads = (params: LoadListParams) =>
    useQuery({
        queryKey: loadKeys.list(params),
        queryFn: async ({ signal }) => loadPageEnvelopeSchema.parse(await local.get(apiRoutes.loads(params), { signal })).data,
        placeholderData: keepPreviousData,
        staleTime: REFRESH_MS.tracking,
        ...READ_RETRY,
    });

export const useLoad = (loadId: string, initial?: LoadDto) =>
    useQuery({
        queryKey: loadKeys.detail(loadId),
        queryFn: async ({ signal }) => loadEnvelopeSchema.parse(await local.get(apiRoutes.load(loadId), { signal })).data,
        initialData: initial,
        staleTime: REFRESH_MS.tracking,
        ...READ_RETRY,
    });

export const useLoadCancellation = (loadId: string, enabled: boolean) =>
    useQuery({
        queryKey: loadKeys.cancellation(loadId),
        queryFn: async ({ signal }) => loadCancellationEnvelopeSchema.parse(await local.get(apiRoutes.loadCancellation(loadId), { signal })).data,
        enabled,
        staleTime: 0,
        ...READ_RETRY,
    });

export const useLoadCounts = () =>
    useQuery({
        queryKey: loadKeys.counts(),
        queryFn: async ({ signal }) => loadCountsEnvelopeSchema.parse(await local.get(apiRoutes.loadCounts(), { signal })).data,
        staleTime: REFRESH_MS.counts,
        ...READ_RETRY,
    });

export const useLoadActions = (loadId: string) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (input: LoadTransitionDto) => unwrap(await transitionLoad(loadId, input)),
        onSuccess: (load) => {
            client.setQueryData(loadKeys.detail(loadId), load);
            void client.invalidateQueries({ queryKey: loadKeys.lists() });
            void client.invalidateQueries({ queryKey: loadKeys.counts() });
            void client.invalidateQueries({ queryKey: timelineKeys.load(loadId) });
        },
    });
};

export const useStopInstructions = (loadId: string, stopId: string) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (input: StopInstructionsDto) => unwrap(await updateStopInstructions(loadId, stopId, input)),
        onSuccess: (load) => client.setQueryData(loadKeys.detail(loadId), load),
        onError: () => client.invalidateQueries({ queryKey: loadKeys.detail(loadId) }),
    });
};

export const amendmentKeys = {
    list: (loadId: string) => ["loads", "amendments", loadId] as const,
    detail: (loadId: string, amendmentId: string) => ["loads", "amendments", loadId, amendmentId] as const,
};

const OPEN_AMENDMENT: readonly AmendmentDto["status"][] = ["open", "pendingApproval"];

export const useAmendments = (loadId: string) =>
    useQuery({
        queryKey: amendmentKeys.list(loadId),
        queryFn: async ({ signal }) => amendmentsEnvelopeSchema.parse(await local.get(apiRoutes.loadAmendments(loadId), { signal })).data,
        ...READ_RETRY,
    });

export const useAmendment = (loadId: string, amendmentId: string, initial: AmendmentDto) =>
    useQuery({
        queryKey: amendmentKeys.detail(loadId, amendmentId),
        queryFn: async ({ signal }) => amendmentEnvelopeSchema.parse(await local.get(apiRoutes.loadAmendment(loadId, amendmentId), { signal })).data,
        initialData: initial,
        refetchInterval: ({ state }) => (state.data && OPEN_AMENDMENT.includes(state.data.status) ? AMENDMENT_POLL_MS : false),
        ...READ_RETRY,
    });

export const useDecideAmendment = (loadId: string, amendmentId: string) => {
    const client = useQueryClient();
    const onSuccess = (amendment: AmendmentDto) => {
        client.setQueryData(amendmentKeys.detail(loadId, amendmentId), amendment);
        void client.invalidateQueries({ queryKey: loadKeys.all });
        void client.invalidateQueries({ queryKey: attentionKeys.all });
    };
    const onError = () => void client.invalidateQueries({ queryKey: amendmentKeys.detail(loadId, amendmentId) });
    return {
        accept: useMutation({ mutationFn: async (input: AcceptAmendmentDto) => unwrap(await acceptAmendment(loadId, amendmentId, input)), onSuccess, onError }),
        decline: useMutation({ mutationFn: async (input: DeclineAmendmentDto) => unwrap(await declineAmendment(loadId, amendmentId, input)), onSuccess, onError }),
        withdraw: useMutation({ mutationFn: async (input: WithdrawAmendmentDto) => unwrap(await withdrawAmendment(loadId, amendmentId, input)), onSuccess, onError }),
    };
};

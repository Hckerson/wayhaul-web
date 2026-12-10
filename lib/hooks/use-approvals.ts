import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { decideApproval } from "@/lib/actions/decide-approval";
import { delegateApprovals } from "@/lib/actions/delegate-approvals";
import { endDelegation } from "@/lib/actions/end-delegation";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { APPROVALS } from "@/lib/approvals/constants";
import type { CreateApprovalDelegationDto, DecideApprovalDto } from "@/lib/contract/schemas";
import { attentionKeys } from "@/lib/hooks/use-attention";
import { bidKeys } from "@/lib/hooks/use-bids";
import { loadBoardKeys } from "@/lib/hooks/use-load-board";
import { loadKeys } from "@/lib/hooks/use-loads";
import type { ApprovalQuery } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { approvalEnvelopeSchema, approvalLaneEnvelopeSchema, approvalListEnvelopeSchema, delegationListEnvelopeSchema } from "@/lib/validations/approvals";

export const approvalKeys = {
    all: ["approvals"] as const,
    list: (query: ApprovalQuery) => ["approvals", "list", query] as const,
    detail: (requestId: string) => ["approvals", "detail", requestId] as const,
    lane: (requestId: string) => ["approvals", "lane", requestId] as const,
    delegations: () => ["approvals", "delegations"] as const,
};

const polled = { refetchInterval: APPROVALS.refreshMs, refetchIntervalInBackground: false, refetchOnWindowFocus: true, staleTime: APPROVALS.refreshMs, ...READ_RETRY } as const;

export const useApprovalRequests = (query: ApprovalQuery) =>
    useQuery({
        queryKey: approvalKeys.list(query),
        queryFn: async ({ signal }) => approvalListEnvelopeSchema.parse(await local.get(apiRoutes.approvals(query), { signal })).data,
        placeholderData: keepPreviousData,
        ...polled,
    });

export const useApprovalRequest = (requestId: string | null) =>
    useQuery({
        queryKey: approvalKeys.detail(requestId ?? ""),
        queryFn: async ({ signal }) => approvalEnvelopeSchema.parse(await local.get(apiRoutes.approval(requestId ?? ""), { signal })).data,
        enabled: requestId !== null,
        ...polled,
    });

export const useApprovalLane = (requestId: string | null) =>
    useQuery({
        queryKey: approvalKeys.lane(requestId ?? ""),
        queryFn: async ({ signal }) => approvalLaneEnvelopeSchema.parse(await local.get(apiRoutes.approvalLane(requestId ?? ""), { signal })).data,
        enabled: requestId !== null,
        staleTime: Infinity,
        ...READ_RETRY,
    });

export const useDecideApproval = () => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async ({ requestId, input }: { requestId: string; input: DecideApprovalDto }) => unwrap(await decideApproval(requestId, input)),
        onSettled: () => {
            void client.invalidateQueries({ queryKey: approvalKeys.all });
            void client.invalidateQueries({ queryKey: loadKeys.all });
            void client.invalidateQueries({ queryKey: bidKeys.all });
            void client.invalidateQueries({ queryKey: loadBoardKeys.all });
            void client.invalidateQueries({ queryKey: attentionKeys.all });
        },
    });
};

export const useApprovalDelegations = (enabled: boolean) =>
    useQuery({
        queryKey: approvalKeys.delegations(),
        queryFn: async ({ signal }) => delegationListEnvelopeSchema.parse(await local.get(apiRoutes.approvalDelegations(), { signal })).data,
        enabled,
        ...READ_RETRY,
    });

export const useDelegationActions = () => {
    const client = useQueryClient();
    const onSettled = () => client.invalidateQueries({ queryKey: approvalKeys.all });
    const create = useMutation({ mutationFn: async (input: CreateApprovalDelegationDto) => unwrap(await delegateApprovals(input)), onSettled });
    const end = useMutation({ mutationFn: async (delegationId: string) => unwrap(await endDelegation(delegationId)), onSettled });
    return { create, end };
};

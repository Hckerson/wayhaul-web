import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { decideBidApproval } from "@/lib/actions/decide-bid-approval";
import { respondToBid } from "@/lib/actions/respond-to-bid";
import { respondToCounter } from "@/lib/actions/respond-to-counter";
import { submitBid } from "@/lib/actions/submit-bid";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { BIDDING } from "@/lib/bids/constants";
import type { BidApprovalDecisionDto, BidResponseDto, CarrierBidDto, CarrierBidResponseDto } from "@/lib/contract/schemas";
import { attentionKeys } from "@/lib/hooks/use-attention";
import { loadBoardKeys } from "@/lib/hooks/use-load-board";
import { loadKeys } from "@/lib/hooks/use-loads";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { bidListEnvelopeSchema, myBidEnvelopeSchema } from "@/lib/validations/bids";

export const bidKeys = {
    all: ["bids"] as const,
    list: (loadId: string) => ["bids", "list", loadId] as const,
    mine: (loadId: string) => ["bids", "mine", loadId] as const,
};

const polled = { refetchInterval: BIDDING.refreshMs, refetchIntervalInBackground: false, staleTime: BIDDING.refreshMs, ...READ_RETRY } as const;

export const useBids = (loadId: string, enabled = true) =>
    useQuery({
        queryKey: bidKeys.list(loadId),
        queryFn: async ({ signal }) => bidListEnvelopeSchema.parse(await local.get(apiRoutes.loadBids(loadId), { signal })).data,
        enabled,
        ...polled,
    });

export const useMyBid = (loadId: string) =>
    useQuery({
        queryKey: bidKeys.mine(loadId),
        queryFn: async ({ signal }) => myBidEnvelopeSchema.parse(await local.get(apiRoutes.myBid(loadId), { signal })).data,
        ...polled,
    });

const useSettled = () => {
    const client = useQueryClient();
    return () => {
        void client.invalidateQueries({ queryKey: bidKeys.all });
        void client.invalidateQueries({ queryKey: loadKeys.all });
        void client.invalidateQueries({ queryKey: loadBoardKeys.all });
        void client.invalidateQueries({ queryKey: attentionKeys.all });
    };
};

export const useBidActions = () => {
    const onSettled = useSettled();
    const respond = useMutation({ mutationFn: async ({ bidId, input }: { bidId: string; input: BidResponseDto }) => unwrap(await respondToBid(bidId, input)), onSettled });
    const decide = useMutation({ mutationFn: async ({ bidId, input }: { bidId: string; input: BidApprovalDecisionDto }) => unwrap(await decideBidApproval(bidId, input)), onSettled });
    return { respond, decide };
};

export const useCarrierBidActions = (loadId: string) => {
    const onSettled = useSettled();
    const submit = useMutation({ mutationFn: async (input: CarrierBidDto) => unwrap(await submitBid(loadId, input)), onSettled });
    const respond = useMutation({ mutationFn: async ({ bidId, input }: { bidId: string; input: CarrierBidResponseDto }) => unwrap(await respondToCounter(bidId, input)), onSettled });
    return { submit, respond };
};

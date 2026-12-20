import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { decidePod } from "@/lib/actions/decide-pod";
import { retryPayout } from "@/lib/actions/retry-payout";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { DecidePodDto, PodReviewPageDto } from "@/lib/contract/schemas";
import { FINANCE } from "@/lib/finance/constants";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { payoutFailurePageEnvelopeSchema, podReviewPageEnvelopeSchema } from "@/lib/validations/finance";

export const financeKeys = {
    all: ["finance"] as const,
    pods: () => ["finance", "pods"] as const,
    payouts: () => ["finance", "payouts"] as const,
};

const LIVE = { refetchInterval: FINANCE.refreshMs, refetchIntervalInBackground: false, refetchOnWindowFocus: true, staleTime: FINANCE.refreshMs } as const;

export const usePodQueue = () =>
    useInfiniteQuery({
        queryKey: financeKeys.pods(),
        queryFn: async ({ signal, pageParam }) => podReviewPageEnvelopeSchema.parse(await local.get(apiRoutes.podReviews({ cursor: pageParam || undefined, limit: FINANCE.pageSize }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        ...LIVE,
        ...READ_RETRY,
    });

export const usePayoutFailures = () =>
    useInfiniteQuery({
        queryKey: financeKeys.payouts(),
        queryFn: async ({ signal, pageParam }) => payoutFailurePageEnvelopeSchema.parse(await local.get(apiRoutes.payoutFailures({ cursor: pageParam || undefined, limit: FINANCE.pageSize }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        ...LIVE,
        ...READ_RETRY,
    });

const without = (data: InfiniteData<PodReviewPageDto, string>, reviewId: string): InfiniteData<PodReviewPageDto, string> => ({
    ...data,
    pages: data.pages.map((page) => ({ ...page, items: page.items.filter((item) => item.id !== reviewId), total: Math.max(0, page.total - 1) })),
});

export const useVerifyPod = () => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async ({ reviewId, input }: { reviewId: string; input: DecidePodDto }) => unwrap(await decidePod(reviewId, input)),
        onMutate: async ({ reviewId }) => {
            await client.cancelQueries({ queryKey: financeKeys.pods() });
            const previous = client.getQueryData<InfiniteData<PodReviewPageDto, string>>(financeKeys.pods());
            if (previous) client.setQueryData(financeKeys.pods(), without(previous, reviewId));
            return { previous };
        },
        onError: (_error, _input, context) => {
            if (context?.previous) client.setQueryData(financeKeys.pods(), context.previous);
        },
        onSettled: () => client.invalidateQueries({ queryKey: financeKeys.all }),
    });
};

export const useRetryPayout = () => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async ({ settlementId, idempotencyKey }: { settlementId: string; idempotencyKey: string }) => unwrap(await retryPayout(settlementId, idempotencyKey)),
        onSettled: () => client.invalidateQueries({ queryKey: financeKeys.payouts() }),
    });
};

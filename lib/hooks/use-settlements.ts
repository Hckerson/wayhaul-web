import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestQuickPay } from "@/lib/actions/request-quick-pay";
import { requestRemittances } from "@/lib/actions/request-remittances";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { QuickPayRequestDto } from "@/lib/contract/schemas";
import { REFRESH_MS } from "@/lib/loads/constants";
import { SETTLEMENTS } from "@/lib/settlements/constants";
import type { SettlementListParams } from "@/lib/types";
import { failureFrom, READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { quickPayQuoteEnvelopeSchema, settlementEnvelopeSchema, settlementPageEnvelopeSchema } from "@/lib/validations/settlements";

const RETRYABLE = new Set(["timeout", "server"]);
const RETRIES = 2;

export const settlementKeys = {
    all: ["settlements"] as const,
    summary: () => ["settlements", "summary"] as const,
    lists: () => ["settlements", "list"] as const,
    detail: (settlementId: string) => ["settlements", "detail", settlementId] as const,
    quote: (settlementIds: readonly string[]) => ["settlements", "quote", ...settlementIds] as const,
};

export const useSettlements = (params: SettlementListParams) =>
    useInfiniteQuery({
        queryKey: [...settlementKeys.lists(), params],
        queryFn: async ({ pageParam, signal }) => {
            const page = { ...params, cursor: pageParam || undefined, limit: SETTLEMENTS.pageSize };
            return settlementPageEnvelopeSchema.parse(await local.get(apiRoutes.settlements(page), { signal })).data;
        },
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: true,
        staleTime: REFRESH_MS.tracking,
        ...READ_RETRY,
    });

export const useSettlement = (settlementId: string | null) =>
    useQuery({
        queryKey: settlementKeys.detail(settlementId ?? ""),
        queryFn: async ({ signal }) => settlementEnvelopeSchema.parse(await local.get(apiRoutes.settlement(settlementId ?? ""), { signal })).data,
        enabled: settlementId !== null,
        refetchOnWindowFocus: true,
        ...READ_RETRY,
    });

export const useQuickPayQuote = (settlementIds: readonly string[]) =>
    useQuery({
        queryKey: settlementKeys.quote(settlementIds),
        queryFn: async ({ signal }) => quickPayQuoteEnvelopeSchema.parse(await local.get(apiRoutes.quickPayQuote(settlementIds), { signal })).data,
        enabled: settlementIds.length > 0,
        staleTime: 0,
        retry: false,
    });

export const useRequestQuickPay = () => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (input: QuickPayRequestDto) => unwrap(await requestQuickPay(input)),
        retry: (count, error) => count < RETRIES && RETRYABLE.has(failureFrom(error)?.errorClass ?? ""),
        onSettled: () => client.invalidateQueries({ queryKey: settlementKeys.all }),
    });
};

export const useRequestRemittances = () => useMutation({ mutationFn: async (settlementIds: readonly string[]) => unwrap(await requestRemittances({ settlementIds: [...settlementIds] })) });

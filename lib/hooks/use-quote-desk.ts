import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { claimQuoteRequest } from "@/lib/actions/claim-quote-request";
import { declineQuoteRequest } from "@/lib/actions/decline-quote-request";
import { priceQuoteRequest } from "@/lib/actions/price-quote-request";
import { releaseQuoteRequest } from "@/lib/actions/release-quote-request";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { DeclineQuoteRequestDto, PriceQuoteRequestDto, QuoteDeskRequestDto } from "@/lib/contract/schemas";
import { QUOTE_DESK } from "@/lib/ops/constants";
import type { QuoteDeskQuery } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { laneEvidenceEnvelopeSchema, quoteDeskRequestEnvelopeSchema, quoteQueueEnvelopeSchema } from "@/lib/validations/quote-requests";

export const quoteDeskKeys = {
    all: ["quote-desk"] as const,
    queue: (query: QuoteDeskQuery) => ["quote-desk", "queue", query] as const,
    request: (requestId: string) => ["quote-desk", "request", requestId] as const,
    evidence: (requestId: string) => ["quote-desk", "evidence", requestId] as const,
};

export const useQuoteQueue = (query: QuoteDeskQuery) =>
    useQuery({
        queryKey: quoteDeskKeys.queue(query),
        queryFn: async ({ signal }) => quoteQueueEnvelopeSchema.parse(await local.get(apiRoutes.quoteQueue(query), { signal })).data,
        placeholderData: keepPreviousData,
        refetchInterval: QUOTE_DESK.pollMs,
        ...READ_RETRY,
    });

export const useQuoteRequest = (requestId: string | null) =>
    useQuery({
        queryKey: quoteDeskKeys.request(requestId ?? ""),
        queryFn: async ({ signal }) => quoteDeskRequestEnvelopeSchema.parse(await local.get(apiRoutes.quoteRequest(requestId ?? ""), { signal })).data,
        enabled: requestId !== null,
        refetchInterval: QUOTE_DESK.pollMs,
        ...READ_RETRY,
    });

export const useLaneEvidence = (requestId: string | null) =>
    useQuery({
        queryKey: quoteDeskKeys.evidence(requestId ?? ""),
        queryFn: async ({ signal }) => laneEvidenceEnvelopeSchema.parse(await local.get(apiRoutes.quoteEvidence(requestId ?? ""), { signal })).data,
        enabled: requestId !== null,
        ...READ_RETRY,
    });

export const useQuoteDeskActions = (requestId: string) => {
    const client = useQueryClient();
    const onSuccess = (request: QuoteDeskRequestDto) => client.setQueryData(quoteDeskKeys.request(requestId), request);
    const onSettled = () => client.invalidateQueries({ queryKey: quoteDeskKeys.all });
    const version = (request: QuoteDeskRequestDto) => ({ version: request.version });
    return {
        claim: useMutation({ mutationFn: async (request: QuoteDeskRequestDto) => unwrap(await claimQuoteRequest(requestId, version(request))), onSuccess, onSettled }),
        release: useMutation({ mutationFn: async (request: QuoteDeskRequestDto) => unwrap(await releaseQuoteRequest(requestId, version(request))), onSuccess, onSettled }),
        price: useMutation({ mutationFn: async (input: PriceQuoteRequestDto) => unwrap(await priceQuoteRequest(requestId, input)), onSuccess, onSettled }),
        decline: useMutation({ mutationFn: async (input: DeclineQuoteRequestDto) => unwrap(await declineQuoteRequest(requestId, input)), onSuccess, onSettled }),
    };
};

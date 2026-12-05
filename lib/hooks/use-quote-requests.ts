import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestCustomQuote } from "@/lib/actions/request-custom-quote";
import { withdrawQuoteRequest } from "@/lib/actions/withdraw-quote-request";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { CreateQuoteRequestDto, QuoteRequestDto } from "@/lib/contract/schemas";
import { QUOTE_DESK } from "@/lib/ops/constants";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { quoteRequestsEnvelopeSchema } from "@/lib/validations/quote-requests";

export const quoteRequestKeys = {
    draft: (draftId: string) => ["quote-requests", "draft", draftId] as const,
};

const waiting = (requests: readonly QuoteRequestDto[] | undefined) => requests?.[0]?.status === "requested";

export const useQuoteRequests = (draftId: string | null) =>
    useQuery({
        queryKey: quoteRequestKeys.draft(draftId ?? ""),
        queryFn: async ({ signal }) => quoteRequestsEnvelopeSchema.parse(await local.get(apiRoutes.draftQuoteRequests(draftId ?? ""), { signal })).data,
        enabled: draftId !== null,
        refetchInterval: ({ state }) => (waiting(state.data) ? QUOTE_DESK.pollMs : false),
        ...READ_RETRY,
    });

export const useQuoteRequestActions = (draftId: string) => {
    const client = useQueryClient();
    const onSettled = () => client.invalidateQueries({ queryKey: quoteRequestKeys.draft(draftId) });
    const request = useMutation({ mutationFn: async (input: CreateQuoteRequestDto) => unwrap(await requestCustomQuote(draftId, input)), onSettled });
    const withdraw = useMutation({ mutationFn: async ({ id, version }: QuoteRequestDto) => unwrap(await withdrawQuoteRequest(draftId, id, { version })), onSettled });
    return { request, withdraw };
};

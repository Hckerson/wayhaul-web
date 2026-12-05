import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { ATTENTION } from "@/lib/attention/constants";
import type { AttentionScope } from "@/lib/types";
import { READ_RETRY } from "@/lib/utils/action-result";
import { attentionEnvelopeSchema } from "@/lib/validations/attention";

export const attentionKeys = {
    all: ["attention"] as const,
    list: (scope: AttentionScope) => ["attention", scope] as const,
};

export const useAttentionItems = (scope: AttentionScope) =>
    useQuery({
        queryKey: attentionKeys.list(scope),
        queryFn: async ({ signal }) => attentionEnvelopeSchema.parse(await local.get(apiRoutes.attention(scope), { signal })).data,
        placeholderData: keepPreviousData,
        refetchInterval: ATTENTION.refreshMs,
        refetchOnWindowFocus: true,
        staleTime: ATTENTION.refreshMs,
        ...READ_RETRY,
    });

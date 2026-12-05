import { useQuery } from "@tanstack/react-query";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { settlementKeys } from "@/lib/hooks/use-settlements";
import { REFRESH_MS } from "@/lib/loads/constants";
import { READ_RETRY } from "@/lib/utils/action-result";
import { settlementSummaryEnvelopeSchema } from "@/lib/validations/attention";

export const useSettlementSummary = () =>
    useQuery({
        queryKey: settlementKeys.summary(),
        queryFn: async ({ signal }) => settlementSummaryEnvelopeSchema.parse(await local.get(apiRoutes.settlementSummary(), { signal })).data,
        refetchOnWindowFocus: true,
        staleTime: REFRESH_MS.tracking,
        ...READ_RETRY,
    });

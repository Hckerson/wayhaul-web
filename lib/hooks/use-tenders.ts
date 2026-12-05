import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { declineTender, skipTender } from "@/lib/actions/tenders";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { attentionKeys } from "@/lib/hooks/use-attention";
import { tenderKeys } from "@/lib/hooks/use-preferred-carriers";
import { TENDER } from "@/lib/tenders/constants";
import { failureFrom, unwrap } from "@/lib/utils/action-result";
import { tenderProgressEnvelopeSchema } from "@/lib/validations/tenders";

const RETRIES = 2;

export const useTenderProgress = (loadId: string) =>
    useQuery({
        queryKey: tenderKeys.load(loadId),
        queryFn: async ({ signal }) => tenderProgressEnvelopeSchema.parse(await local.get(apiRoutes.loadTenders(loadId), { signal })).data,
        refetchInterval: TENDER.refreshMs,
        refetchOnWindowFocus: true,
        retry: (count, error) => count < RETRIES && failureFrom(error)?.errorClass !== "not-found",
    });

export const useTenderActions = (loadId: string) => {
    const client = useQueryClient();
    const settle = () => {
        void client.invalidateQueries({ queryKey: tenderKeys.load(loadId) });
        void client.invalidateQueries({ queryKey: attentionKeys.all });
    };
    const skip = useMutation({ mutationFn: async () => unwrap(await skipTender(loadId)), onSettled: settle });
    const decline = useMutation({ mutationFn: async (reason: string | null) => unwrap(await declineTender(loadId, { reason })), onSettled: settle });
    return { skip, decline };
};

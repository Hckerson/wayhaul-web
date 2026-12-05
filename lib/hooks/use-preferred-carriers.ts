import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addPreferredCarrier, removePreferredCarrier } from "@/lib/actions/preferred-carriers";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { TENDER } from "@/lib/tenders/constants";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { carrierMatchesEnvelopeSchema, preferredListEnvelopeSchema } from "@/lib/validations/tenders";

export const tenderKeys = {
    all: ["tenders"] as const,
    preferred: () => ["tenders", "preferred"] as const,
    search: (q: string) => ["tenders", "search", q] as const,
    rules: () => ["tenders", "rules"] as const,
    load: (loadId: string) => ["tenders", "load", loadId] as const,
};

export const usePreferredCarriers = () =>
    useQuery({
        queryKey: tenderKeys.preferred(),
        queryFn: async ({ signal }) => preferredListEnvelopeSchema.parse(await local.get(apiRoutes.preferredCarriers(), { signal })).data,
        refetchOnWindowFocus: true,
        ...READ_RETRY,
    });

export const useCarrierSearch = (q: string) =>
    useQuery({
        queryKey: tenderKeys.search(q),
        queryFn: async ({ signal }) => carrierMatchesEnvelopeSchema.parse(await local.get(apiRoutes.carrierSearch(q), { signal })).data,
        enabled: q.trim().length >= TENDER.searchMin,
        placeholderData: keepPreviousData,
        ...READ_RETRY,
    });

export const usePreferredActions = () => {
    const client = useQueryClient();
    const settle = () => client.invalidateQueries({ queryKey: tenderKeys.all });
    const add = useMutation({ mutationFn: async (carrierId: string) => unwrap(await addPreferredCarrier({ carrierId })), onSuccess: settle });
    const remove = useMutation({ mutationFn: async (carrierId: string) => unwrap(await removePreferredCarrier(carrierId)), onSuccess: settle });
    return { add, remove };
};

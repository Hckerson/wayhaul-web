import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dismissRecommendation } from "@/lib/actions/dismiss-recommendation";
import { watchLoad } from "@/lib/actions/watch-load";
import type { RecommendedLoadDto } from "@/lib/contract/schemas";
import { fleetPlanKeys } from "@/lib/hooks/use-fleet-plan";
import { unwrap } from "@/lib/utils/action-result";

type Recommended = RecommendedLoadDto[];

const key = fleetPlanKeys.recommended;

export const useRecommendationActions = () => {
    const client = useQueryClient();

    const change = async (update: (items: Recommended) => Recommended) => {
        await client.cancelQueries({ queryKey: key });
        const saved = client.getQueriesData<Recommended>({ queryKey: key });
        client.setQueriesData<Recommended>({ queryKey: key }, (items) => (items ? update(items) : items));
        return saved;
    };

    const restore = (saved: Awaited<ReturnType<typeof change>> | undefined) => saved?.forEach(([queryKey, data]) => client.setQueryData(queryKey, data));

    const drop = (loadId: string) => client.setQueriesData<Recommended>({ queryKey: key }, (items) => items?.filter((item) => item.loadId !== loadId));

    const dismiss = useMutation({
        mutationFn: async (loadId: string) => unwrap(await dismissRecommendation(loadId)),
        onMutate: (loadId) => change((items) => items.filter((item) => item.loadId !== loadId)),
        onError: (_error, _loadId, saved) => restore(saved),
    });

    const watch = useMutation({
        mutationFn: async ({ loadId, watched }: { loadId: string; watched: boolean }) => unwrap(await watchLoad(loadId, { watched })),
        onMutate: ({ loadId, watched }) => change((items) => items.map((item) => (item.loadId === loadId ? { ...item, watched } : item))),
        onError: (_error, _input, saved) => restore(saved),
    });

    return { dismiss, watch, drop };
};

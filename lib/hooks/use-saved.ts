import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteSavedSearch } from "@/lib/actions/delete-saved-search";
import { saveSearch } from "@/lib/actions/save-search";
import { updateSavedSearch } from "@/lib/actions/update-saved-search";
import { viewSavedSearch } from "@/lib/actions/view-saved-search";
import { watchLoad } from "@/lib/actions/watch-load";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { CreateSavedSearchDto, DeleteSavedSearchDto, LoadBookingDto, SavedSearchDto, SavedSearchListDto, UpdateSavedSearchDto, WatchedLoadListDto } from "@/lib/contract/schemas";
import { fleetPlanKeys } from "@/lib/hooks/use-fleet-plan";
import { loadBoardKeys } from "@/lib/hooks/use-load-board";
import { SAVED } from "@/lib/saved/constants";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { savedSearchListEnvelopeSchema, watchedLoadsEnvelopeSchema } from "@/lib/validations/saved";

export const savedSearchKeys = {
    all: ["saved-searches"] as const,
    list: () => ["saved-searches", "list"] as const,
};

export const watchedKeys = {
    list: () => ["watched-loads"] as const,
};

export const useSavedSearches = (enabled = true) =>
    useQuery({
        queryKey: savedSearchKeys.list(),
        queryFn: async ({ signal }) => savedSearchListEnvelopeSchema.parse(await local.get(apiRoutes.savedSearches(), { signal })).data,
        staleTime: SAVED.refreshMs,
        enabled,
        ...READ_RETRY,
    });

export const useWatchedLoads = () =>
    useQuery({
        queryKey: watchedKeys.list(),
        queryFn: async ({ signal }) => watchedLoadsEnvelopeSchema.parse(await local.get(apiRoutes.watchedLoads(), { signal })).data,
        staleTime: SAVED.refreshMs,
        ...READ_RETRY,
    });

export const useSavedSearchActions = () => {
    const client = useQueryClient();
    const onSettled = () => client.invalidateQueries({ queryKey: savedSearchKeys.all });
    const replace = (search: SavedSearchDto) =>
        client.setQueryData<SavedSearchListDto>(savedSearchKeys.list(), (list) => list && { ...list, items: list.items.map((item) => (item.id === search.id ? search : item)) });

    const create = useMutation({ mutationFn: async (input: CreateSavedSearchDto) => unwrap(await saveSearch(input)), onSettled });
    const update = useMutation({ mutationFn: async ({ searchId, input }: { searchId: string; input: UpdateSavedSearchDto }) => unwrap(await updateSavedSearch(searchId, input)), onSuccess: replace, onSettled });
    const remove = useMutation({ mutationFn: async ({ searchId, input }: { searchId: string; input: DeleteSavedSearchDto }) => unwrap(await deleteSavedSearch(searchId, input)), onSettled });
    const view = useMutation({ mutationFn: async (searchId: string) => unwrap(await viewSavedSearch(searchId)), onSuccess: replace });
    return { create, update, remove, view };
};

export const useWatchLoad = () => {
    const client = useQueryClient();
    const mark = (loadId: string, watched: boolean) => client.setQueryData<LoadBookingDto>(loadBoardKeys.booking(loadId), (booking) => booking && { ...booking, watched });

    return useMutation({
        mutationFn: async ({ loadId, watched }: { loadId: string; watched: boolean }) => unwrap(await watchLoad(loadId, { watched })),
        onMutate: async ({ loadId, watched }) => {
            await client.cancelQueries({ queryKey: watchedKeys.list() });
            const before = client.getQueryData<WatchedLoadListDto>(watchedKeys.list());
            if (!watched) client.setQueryData<WatchedLoadListDto>(watchedKeys.list(), (list) => list && { ...list, items: list.items.filter((item) => item.loadId !== loadId) });
            mark(loadId, watched);
            return { before };
        },
        onError: (_error, { loadId, watched }, context) => {
            client.setQueryData(watchedKeys.list(), context?.before);
            mark(loadId, !watched);
        },
        onSettled: () => {
            void client.invalidateQueries({ queryKey: watchedKeys.list() });
            void client.invalidateQueries({ queryKey: fleetPlanKeys.recommended });
        },
    });
};

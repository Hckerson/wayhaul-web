import { routes } from "@/lib/contract/routes";
import { createSavedSearch, deleteSavedSearch, listSavedSearches, updateSavedSearch, viewSavedSearch } from "@/lib/mocks/saved-searches";
import { listWatched } from "@/lib/mocks/watched";
import type { MockHandler } from "@/lib/types";

export const SAVED_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.loadBoardWatched()}`]: listWatched,
    [`GET ${routes.savedSearchesList()}`]: listSavedSearches,
    [`POST ${routes.savedSearchesCreate()}`]: createSavedSearch,
    [`PATCH ${routes.savedSearchesUpdate(":searchId")}`]: updateSavedSearch,
    [`DELETE ${routes.savedSearchesRemove(":searchId")}`]: deleteSavedSearch,
    [`POST ${routes.savedSearchesViewed(":searchId")}`]: viewSavedSearch,
};

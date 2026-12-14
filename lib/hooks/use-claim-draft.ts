import { useMemo, useSyncExternalStore } from "react";
import { blankClaimDraft, claimDraftStore } from "@/lib/claims/draft";

export const useClaimDraft = (loadId: string, subjectId: string | null) => {
    const stored = useSyncExternalStore(claimDraftStore.subscribe, claimDraftStore.snapshot, claimDraftStore.server);
    const blank = useMemo(() => blankClaimDraft(loadId, subjectId), [loadId, subjectId]);
    return stored && stored.loadId === loadId && stored.subjectId === subjectId ? stored : blank;
};

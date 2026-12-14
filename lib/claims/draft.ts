import { differenceInDays } from "date-fns";
import { nanoid } from "nanoid";
import { CLAIMS } from "@/lib/claims/constants";
import type { ClaimDraft } from "@/lib/types";
import { storage } from "@/lib/utils/local-storage";
import { claimDraftSchema } from "@/lib/validations/claims";

const listeners = new Set<() => void>();

export const blankClaimDraft = (loadId: string, subjectId: string | null): ClaimDraft => ({
    key: nanoid(),
    savedAt: "",
    loadId,
    subjectId,
    type: subjectId ? "billing" : null,
    amount: "",
    description: "",
    documentIds: [],
});

const SERVER_DRAFT: ClaimDraft | null = null;
let cache: { raw: string | null; draft: ClaimDraft | null } | null = null;

const parse = (raw: string | null): ClaimDraft | null => {
    if (!raw) return null;
    try {
        const draft = claimDraftSchema.parse(JSON.parse(raw));
        return differenceInDays(new Date(), new Date(draft.savedAt)) > CLAIMS.draftMaxAgeDays ? null : draft;
    } catch {
        return null;
    }
};

const emit = () => listeners.forEach((listener) => listener());

export const claimDraftStore = {
    subscribe: (listener: () => void) => {
        listeners.add(listener);
        window.addEventListener("storage", listener);
        return () => {
            listeners.delete(listener);
            window.removeEventListener("storage", listener);
        };
    },
    snapshot: (): ClaimDraft | null => {
        const raw = storage.getItem(CLAIMS.draftKey) ?? null;
        if (cache?.raw !== raw) cache = { raw, draft: parse(raw) };
        return cache.draft;
    },
    server: () => SERVER_DRAFT,
    save: (draft: ClaimDraft) => {
        storage.setItem(CLAIMS.draftKey, JSON.stringify({ ...draft, savedAt: new Date().toISOString() }));
        emit();
    },
    clear: () => {
        storage.removeItem(CLAIMS.draftKey);
        cache = null;
        emit();
    },
};

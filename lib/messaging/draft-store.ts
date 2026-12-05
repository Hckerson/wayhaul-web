import { MESSAGING } from "@/lib/messaging/constants";
import type { StoredDrafts, ThreadDraft } from "@/lib/types";
import { storage } from "@/lib/utils/local-storage";
import { storedDraftsSchema } from "@/lib/validations/messaging";

const listeners = new Set<() => void>();
const NONE: StoredDrafts = {};
export const EMPTY_DRAFT: ThreadDraft = { text: "", unsent: [] };
let cache: { key: string; raw: string | null; drafts: StoredDrafts } | null = null;

const keyOf = (userId: string) => `${MESSAGING.draftKey}:${userId}`;

const parse = (raw: string | null): StoredDrafts => {
    if (!raw) return NONE;
    try {
        return storedDraftsSchema.parse(JSON.parse(raw));
    } catch {
        return NONE;
    }
};

const snapshot = (userId: string): StoredDrafts => {
    const key = keyOf(userId);
    const raw = storage.getItem(key) ?? null;
    if (cache?.key !== key || cache.raw !== raw) cache = { key, raw, drafts: parse(raw) };
    return cache.drafts;
};

export const draftStore = {
    subscribe: (listener: () => void) => {
        listeners.add(listener);
        window.addEventListener("storage", listener);
        return () => {
            listeners.delete(listener);
            window.removeEventListener("storage", listener);
        };
    },
    snapshot,
    server: (): StoredDrafts => NONE,
    update: (userId: string, threadId: string, change: (draft: ThreadDraft) => ThreadDraft) => {
        const drafts = snapshot(userId);
        const next = change(drafts[threadId] ?? EMPTY_DRAFT);
        const rest = Object.fromEntries(Object.entries(drafts).filter(([key]) => key !== threadId));
        storage.setItem(keyOf(userId), JSON.stringify(next.text || next.unsent.length > 0 ? { ...rest, [threadId]: next } : rest));
        listeners.forEach((listener) => listener());
    },
};

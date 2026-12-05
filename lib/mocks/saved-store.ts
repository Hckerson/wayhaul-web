import { TIME_MS } from "@/lib/constants";
import { MOCK_SAVED_SEARCHES } from "@/lib/data/mocks/saved";
import type { MockSavedSearch, MockSavedSearchSpec } from "@/lib/types";

const holder = globalThis as typeof globalThis & { haulrSavedSearches?: Map<string, MockSavedSearch>; haulrSavedSeeded?: Set<string> };

const iso = (instant: number) => new Date(instant).toISOString();

const searchFrom = (spec: MockSavedSearchSpec, now: number): MockSavedSearch => ({
    id: spec.id,
    owner: spec.owner,
    name: spec.name,
    query: spec.query,
    alert: {
        channels: [...spec.channels],
        frequency: spec.frequency,
        paused: spec.pausedForDays !== undefined,
        pausedUntil: spec.pausedForDays === undefined ? null : iso(now + spec.pausedForDays * TIME_MS.day),
    },
    lastViewedAt: iso(now - spec.viewedHoursAgo * TIME_MS.hour),
    createdAt: iso(now - spec.ageDays * TIME_MS.day),
    version: 1,
    keys: [],
});

export const savedStore = () => {
    const store = (holder.haulrSavedSearches ??= new Map());
    const seeded = (holder.haulrSavedSeeded ??= new Set());
    const now = new Date().getTime();
    MOCK_SAVED_SEARCHES.filter(({ id }) => !seeded.has(id)).forEach((spec) => {
        seeded.add(spec.id);
        store.set(spec.id, searchFrom(spec, now));
    });
    store.forEach((search) => {
        const { paused, pausedUntil } = search.alert;
        if (paused && pausedUntil && Date.parse(pausedUntil) <= now) search.alert = { ...search.alert, paused: false, pausedUntil: null };
    });
    return store;
};

export const searchesOf = (owner: string) => [...savedStore().values()].filter((search) => search.owner === owner);

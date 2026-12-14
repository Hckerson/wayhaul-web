import { z } from "zod";
import { CARRIER_ONBOARDING } from "@/lib/carrier-onboarding/constants";
import { TIME_MS } from "@/lib/constants";
import { companyUploadRequestDtoSchema } from "@/lib/contract/schemas";
import type { QueuedUpload } from "@/lib/types";
import { createSealedStore, OWNER_INDEX, settle } from "@/lib/utils/sealed-store";

const STORES = { uploads: "uploads", keys: "keys" } as const;
const EMPTY: readonly QueuedUpload[] = [];

const entrySchema = z.object({
    id: z.string(),
    owner: z.string(),
    organisation: z.string(),
    fileName: z.string(),
    contentType: z.string(),
    request: companyUploadRequestDtoSchema.omit({ fileName: true, contentType: true, sizeBytes: true }),
    createdAt: z.number(),
    failure: z.string().nullable(),
});

const { objects, seal, unseal, forget } = createSealedStore({
    database: CARRIER_ONBOARDING.queueDatabase,
    version: 1,
    keyStore: STORES.keys,
    stores: [
        { name: STORES.uploads, keyPath: "id", byOwner: true },
        { name: STORES.keys, keyPath: OWNER_INDEX, byOwner: false },
    ],
});

let entries: readonly QueuedUpload[] = EMPTY;
const listeners = new Set<() => void>();

const publish = (next: readonly QueuedUpload[]) => {
    entries = next;
    listeners.forEach((listener) => listener());
};

const expired = (entry: QueuedUpload) => new Date().getTime() - entry.createdAt > CARRIER_ONBOARDING.queueDays * TIME_MS.day;

export const uploadQueue = {
    subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    },
    snapshot: () => entries,
    serverSnapshot: () => EMPTY,

    load: async (owner: string) => {
        const store = await objects(STORES.uploads, "readwrite");
        const records: unknown[] = await settle(store.index(OWNER_INDEX).getAll(owner));
        const parsed = records.flatMap((record) => {
            const entry = entrySchema.safeParse(record);
            return entry.success ? [entry.data] : [];
        });
        await Promise.all(parsed.filter(expired).map((entry) => settle(store.delete(entry.id))));
        publish(parsed.filter((entry) => !expired(entry)).sort((first, second) => first.createdAt - second.createdAt));
    },

    add: async (entry: QueuedUpload, file: File) => {
        const sealed = await seal(entry.owner, new Uint8Array(await file.arrayBuffer()));
        await settle((await objects(STORES.uploads, "readwrite")).put({ ...entry, ...sealed }));
        publish([...entries.filter((known) => known.id !== entry.id), entry]);
    },

    file: async (entry: QueuedUpload) => {
        const bytes = await unseal(entry.owner, await settle((await objects(STORES.uploads)).get(entry.id)));
        return bytes ? new File([bytes], entry.fileName, { type: entry.contentType }) : null;
    },

    remove: async (id: string) => {
        await settle((await objects(STORES.uploads, "readwrite")).delete(id));
        publish(entries.filter((entry) => entry.id !== id));
    },

    fail: async (entry: QueuedUpload, reason: string) => {
        const store = await objects(STORES.uploads, "readwrite");
        const record: unknown = await settle(store.get(entry.id));
        if (record instanceof Object) await settle(store.put({ ...record, failure: reason }));
        publish(entries.map((known) => (known.id === entry.id ? { ...known, failure: reason } : known)));
    },

    purge: async (owner: string) => {
        const store = await objects(STORES.uploads, "readwrite");
        const ids = await settle(store.index(OWNER_INDEX).getAllKeys(owner));
        await Promise.all(ids.map((id) => settle(store.delete(id))));
        await forget(owner);
        publish(entries.filter((entry) => entry.owner !== owner));
    },
};

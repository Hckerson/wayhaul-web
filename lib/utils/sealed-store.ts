import { z } from "zod";

export interface SealedObjectStore {
    name: string;
    keyPath: string;
    byOwner: boolean;
}

interface SealedStoreConfig {
    database: string;
    version: number;
    stores: readonly SealedObjectStore[];
    keyStore: string;
}

export const OWNER_INDEX = "owner";
const CIPHER = "AES-GCM";
const IV_BYTES = 12;

export const sealedSchema = z.object({ iv: z.instanceof(Uint8Array), data: z.instanceof(ArrayBuffer) });
const keySchema = z.object({ key: z.instanceof(CryptoKey) });

export const settle = <T>(request: IDBRequest<T>) =>
    new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

export const createSealedStore = ({ database: name, version, stores, keyStore }: SealedStoreConfig) => {
    let database: Promise<IDBDatabase> | null = null;
    const keys = new Map<string, Promise<CryptoKey>>();

    const connect = () =>
        (database ??= new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open(name, version);
            request.onupgradeneeded = () => {
                const db = request.result;
                stores.forEach((store) => {
                    const created = db.createObjectStore(store.name, { keyPath: store.keyPath });
                    if (store.byOwner) created.createIndex(OWNER_INDEX, OWNER_INDEX);
                });
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }));

    const objects = async (store: string, mode: IDBTransactionMode = "readonly") => (await connect()).transaction(store, mode).objectStore(store);

    const createKey = async (owner: string) => {
        const stored = keySchema.safeParse(await settle((await objects(keyStore)).get(owner)));
        if (stored.success) return stored.data.key;
        const key = await crypto.subtle.generateKey({ name: CIPHER, length: 256 }, false, ["encrypt", "decrypt"]);
        await settle((await objects(keyStore, "readwrite")).put({ owner, key }));
        return key;
    };

    const keyFor = (owner: string) => {
        const known = keys.get(owner) ?? createKey(owner);
        keys.set(owner, known);
        return known;
    };

    const seal = async (owner: string, bytes: Uint8Array<ArrayBuffer>) => {
        const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
        return { iv, data: await crypto.subtle.encrypt({ name: CIPHER, iv }, await keyFor(owner), bytes) };
    };

    const unseal = async (owner: string, record: unknown) => {
        const sealed = sealedSchema.safeParse(record);
        if (!sealed.success) return null;
        const iv = new Uint8Array(sealed.data.iv);
        return new Uint8Array(await crypto.subtle.decrypt({ name: CIPHER, iv }, await keyFor(owner), sealed.data.data));
    };

    const forget = async (owner: string) => {
        keys.delete(owner);
        await settle((await objects(keyStore, "readwrite")).delete(owner));
    };

    return { objects, seal, unseal, forget };
};

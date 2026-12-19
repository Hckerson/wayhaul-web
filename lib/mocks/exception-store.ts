import { nanoid } from "nanoid";
import { TIME_MS } from "@/lib/constants";
import { MOCK_EXCEPTION_SEEDS, MOCK_EXCEPTION_TEXT } from "@/lib/data/mocks/exceptions";
import { detect } from "@/lib/mocks/exception-detect";
import type { ExceptionType, MockDetection, MockException } from "@/lib/types";

const holder = globalThis as typeof globalThis & { haulrExceptions?: { store: Map<string, MockException>; seededAt: number } };

const keyOf = (type: ExceptionType, loadId: string) => `${type}:${loadId}`;

const raise = (found: MockDetection): MockException => ({
    ...found,
    id: `exc_${nanoid(10)}`,
    owner: null,
    version: 1,
    status: "open",
    history: [{ id: nanoid(), kind: "raised", byName: MOCK_EXCEPTION_TEXT.system, at: new Date(found.raisedAt).toISOString(), note: found.rule }],
    resolution: null,
    keys: [],
});

const merge = (store: Map<string, MockException>, found: MockDetection) => {
    const known = store.get(keyOf(found.type, found.loadId));
    if (!known) store.set(keyOf(found.type, found.loadId), raise(found));
    else if (known.status === "open") Object.assign(known, { severity: found.severity, rule: found.rule, evidence: found.evidence });
};

export const exceptionStore = (now: number): Map<string, MockException> => {
    const state = (holder.haulrExceptions ??= { store: new Map(), seededAt: now });
    MOCK_EXCEPTION_SEEDS.forEach(({ raisedHoursAgo, ...seed }) => merge(state.store, { ...seed, raisedAt: state.seededAt - raisedHoursAgo * TIME_MS.hour }));
    detect(now).forEach((found) => merge(state.store, found));
    return state.store;
};

export const exceptionById = (exceptionId: string, now: number) => [...exceptionStore(now).values()].find((record) => record.id === exceptionId) ?? null;

export const raiseDetected = (found: MockDetection, now: number) => merge(exceptionStore(now), found);

import { TIME_MS } from "@/lib/constants";
import type { AmendmentTermDto, AmendmentValueDto } from "@/lib/contract/schemas";
import { MOCK_AMENDMENT_SEEDS, MOCK_AMENDMENT_TEXT } from "@/lib/data/mocks/amendments";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { amendmentStopTerm } from "@/lib/loads/constants";
import { freightStore } from "@/lib/mocks/freight-store";
import { mockStore } from "@/lib/mocks/store";
import type { AmendmentStatus, MockAmendment, MockAmendmentTerms, MockLoad, MockStop } from "@/lib/types";

const holder = globalThis as typeof globalThis & { haulrAmendments?: Map<string, MockAmendment> };
const iso = (instant: number) => new Date(instant).toISOString();
const NONE: AmendmentValueDto = { text: null, start: null, end: null, number: null };

const seed = () => {
    const { loads } = freightStore();
    const store = new Map<string, MockAmendment>();
    MOCK_AMENDMENT_SEEDS.forEach(({ id, loadId, proposer, proposedHoursAgo, respondInHours, material, status, decidedHoursAgo, decidedBy, revision, changes, shipperDeltaCents, carrierDeltaCents }) => {
        const load = loads.get(loadId);
        if (!load) return;
        const proposedAt = load.seededAt - proposedHoursAgo * TIME_MS.hour;
        const amendment: MockAmendment = {
            id,
            loadId,
            proposer,
            proposedAt,
            respondBy: load.seededAt + respondInHours * TIME_MS.hour,
            material,
            status,
            version: 1,
            revisedAt: null,
            terms: { changes, shipperDeltaCents, carrierDeltaCents },
            revision: revision ? { ...revision, at: load.seededAt + revision.afterMinutes * TIME_MS.minute } : null,
            frozen: null,
            decision: null,
            approvalRequestId: null,
            keys: [],
        };
        const signer = [...mockStore().users.values()].find((user) => user.id === decidedBy)?.name ?? null;
        if (status === "accepted" && signer) {
            amendment.decision = { outcome: "accepted", byName: signer, at: iso(load.seededAt - (decidedHoursAgo ?? 0) * TIME_MS.hour), reason: null, cancelledLoad: false, signerName: signer };
        }
        store.set(id, amendment);
    });
    return store;
};

export const amendments = () => (holder.haulrAmendments ??= seed());

export const settle = (amendment: MockAmendment, now: number) => {
    const { revision } = amendment;
    if (amendment.status !== "open" || !revision || revision.at > now) return amendment;
    Object.assign(amendment, { terms: revision, revision: null, version: amendment.version + 1, revisedAt: revision.at } satisfies Partial<MockAmendment>);
    return amendment;
};

export const statusOf = (amendment: MockAmendment, now: number): AmendmentStatus => (amendment.status === "open" && amendment.respondBy <= now ? "lapsed" : amendment.status);

const shifted = (stop: MockStop, hours: number): MockStop => ({
    ...stop,
    windowStart: iso(Date.parse(stop.windowStart) + hours * TIME_MS.hour),
    windowEnd: iso(Date.parse(stop.windowEnd) + hours * TIME_MS.hour),
});

export const proposedStops = (load: MockLoad, { changes }: MockAmendmentTerms) => {
    const stops: MockStop[] = load.stops.map((stop) => ({ ...stop }));
    changes.forEach((change) => {
        if (change.kind === "window") {
            const index = change.stop < 0 ? stops.length + change.stop : change.stop;
            stops[index] = shifted(stops[index], change.shiftHours);
        }
        if (change.kind === "addStop") {
            const opens = load.seededAt + change.opensInHours * TIME_MS.hour;
            const length = Date.parse(load.stops[0].windowEnd) - Date.parse(load.stops[0].windowStart);
            const added: MockStop = { ...stops[0], id: `${load.id}-added-${change.at}`, type: change.type, facility: change.facility, windowStart: iso(opens), windowEnd: iso(opens + length), reference: null, instructions: null, arrivedAt: null, departedAt: null };
            stops.splice(change.at, 0, added);
        }
    });
    return stops.map((stop, index) => ({ ...stop, sequence: index + 1 }));
};

const windowOf = (stop: MockStop): AmendmentValueDto => ({ ...NONE, start: stop.windowStart, end: stop.windowEnd });

const stopTerm = (stop: MockStop, current: MockStop | undefined, proposed: MockStop | undefined): AmendmentTermDto => {
    const { city, region, timeZone } = MOCK_FACILITIES[stop.facility];
    return {
        id: amendmentStopTerm(stop.id),
        label: `${MOCK_AMENDMENT_TEXT.stopTypes[stop.type]} · ${city}, ${region}`,
        kind: "window",
        timeZone,
        current: current ? windowOf(current) : null,
        proposed: proposed ? windowOf(proposed) : null,
    };
};

export const termsOf = (load: MockLoad, terms: MockAmendmentTerms): AmendmentTermDto[] => {
    const proposed = proposedStops(load, terms);
    const stops = proposed.map((stop) => stopTerm(stop, load.stops.find((candidate) => candidate.id === stop.id), stop));
    const equipment = terms.changes.flatMap((change) => (change.kind === "equipment" ? [change.to] : [])).at(-1) ?? load.equipment;
    const weight = terms.changes.reduce((total, change) => total + (change.kind === "weight" ? change.deltaLb : 0), load.weightLb);
    const texts = terms.changes.flatMap((change): AmendmentTermDto[] =>
        change.kind === "text"
            ? [{ id: change.id, label: change.label, kind: "text", timeZone: null, current: change.from === null ? null : { ...NONE, text: change.from }, proposed: change.to === null ? null : { ...NONE, text: change.to } }]
            : [],
    );
    return [
        ...stops,
        { id: "equipment", label: MOCK_AMENDMENT_TEXT.equipment, kind: "equipment", timeZone: null, current: { ...NONE, text: load.equipment }, proposed: { ...NONE, text: equipment } },
        { id: "weight", label: MOCK_AMENDMENT_TEXT.weight, kind: "weight", timeZone: null, current: { ...NONE, number: load.weightLb }, proposed: { ...NONE, number: weight } },
        ...texts,
    ];
};

export const proposerOf = (amendment: MockAmendment) => [...mockStore().users.values()].find((user) => user.id === amendment.proposer);

export const governingVersion = (loadId: string) =>
    Math.max(1, ...[...freightStore().documents.values()].filter((document) => document.loadId === loadId && document.type === "rateConfirmation").map((document) => document.version));

export const openAmendmentOf = (loadId: string, now: number) =>
    [...amendments().values()].map((amendment) => settle(amendment, now)).find((amendment) => amendment.loadId === loadId && (amendment.status === "open" || amendment.status === "pendingApproval")) ?? null;

import { isOpenClaim } from "@/lib/claims/constants";
import { TIME_MS } from "@/lib/constants";
import { MOCK_CLAIMS } from "@/lib/data/mocks/claims";
import { freightStore } from "@/lib/mocks/freight-store";
import type { MockClaim, MockClaimSpec, MockDocument } from "@/lib/types";

interface ClaimStore {
    claims: Map<string, MockClaim>;
    created: Map<string, string>;
    seeded: Set<string>;
}

const holder = globalThis as typeof globalThis & { haulrClaims?: ClaimStore };

const iso = (instant: number) => new Date(instant).toISOString();
const ago = (now: number, hours: number) => iso(now - hours * TIME_MS.hour);
const CONTENT_TYPES = { jpg: "image/jpeg", png: "image/png", pdf: "application/pdf" } as const;
const SEED_BYTES = 182_400;

const contentOf = (fileName: string): MockDocument["contentType"] => (fileName.endsWith(".jpg") ? CONTENT_TYPES.jpg : fileName.endsWith(".png") ? CONTENT_TYPES.png : CONTENT_TYPES.pdf);

const seedDocument = (spec: MockClaimSpec, index: number, now: number) => {
    const evidence = spec.evidence[index];
    const id = `doc_claim_${evidence.fileName.replace(/\W+/g, "_")}`;
    const documents = freightStore().documents;
    if (!documents.has(id))
        documents.set(id, {
            id,
            loadId: spec.loadId,
            type: evidence.type,
            fileName: evidence.fileName,
            contentType: contentOf(evidence.fileName),
            sizeBytes: SEED_BYTES,
            scanStatus: "clean",
            version: 1,
            uploadedByName: evidence.by,
            createdAt: ago(now, evidence.hoursAgo),
        });
    return { documentId: id, addedBy: evidence.by, addedAt: ago(now, evidence.hoursAgo) };
};

const claimFrom = (spec: MockClaimSpec, now: number): MockClaim | null => {
    const load = freightStore().loads.get(spec.loadId);
    const respondent = spec.claimant === load?.shipper ? load.carrier : load?.shipper;
    if (!load || !respondent) return null;
    const last = spec.history[spec.history.length - 1];
    return {
        id: spec.id,
        type: spec.type,
        status: last.status,
        loadId: spec.loadId,
        claimant: spec.claimant,
        respondent,
        amountCents: spec.amountCents,
        description: spec.description,
        subject: spec.subject ?? null,
        evidence: spec.evidence.map((_, index) => seedDocument(spec, index, now)),
        responses: spec.responses.map((response, index) => ({ id: `${spec.id}-r${index + 1}`, author: response.author, role: response.role, body: response.body, documentIds: [], at: ago(now, response.hoursAgo) })),
        turn: spec.turn ? { party: spec.turn.party, deadline: iso(now + spec.turn.inHours * TIME_MS.hour) } : null,
        proposal: spec.proposal ? { ...spec.proposal, at: ago(now, spec.proposal.hoursAgo) } : null,
        decision: spec.decision ? { ...spec.decision, at: ago(now, spec.decision.hoursAgo) } : null,
        history: spec.history.map((entry) => ({ status: entry.status, by: entry.by, at: ago(now, entry.hoursAgo) })),
        filedBy: spec.filedBy,
        filedAt: ago(now, spec.hoursAgo),
        version: spec.history.length,
        keys: [],
        restoreStatus: spec.restoreStatus ?? null,
    };
};

export const claimStore = () => {
    const store = (holder.haulrClaims ??= { claims: new Map(), created: new Map(), seeded: new Set() });
    const now = new Date().getTime();
    MOCK_CLAIMS.filter(({ id }) => !store.seeded.has(id)).forEach((spec) => {
        store.seeded.add(spec.id);
        const claim = claimFrom(spec, now);
        if (claim) store.claims.set(claim.id, claim);
    });
    return store;
};

export const claimsOn = (loadId: string) => [...claimStore().claims.values()].filter((claim) => claim.loadId === loadId);

export const openClaimOn = (itemId: string) => [...claimStore().claims.values()].find((claim) => claim.subject?.itemId === itemId && isOpenClaim(claim.status)) ?? null;

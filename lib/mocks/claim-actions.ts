import { nanoid } from "nanoid";
import { CLAIMS, isOpenClaim } from "@/lib/claims/constants";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { ClaimDto } from "@/lib/contract/schemas";
import { MOCK_CLAIM_MESSAGES as messages } from "@/lib/data/mocks/claim-messages";
import { CURRENCY } from "@/lib/loads/constants";
import { releaseLoad } from "@/lib/mocks/claim-money";
import { toClaim } from "@/lib/mocks/claim-views";
import { visibleClaim } from "@/lib/mocks/claims";
import { withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import type { ClaimRole, MockClaim, MockResponse } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { formatMoney } from "@/lib/utils/currency";
import { addClaimEvidenceSchema, decideClaimSchema, resolveClaimSchema, respondToClaimSchema } from "@/lib/validations/claims";

type Ability = keyof ClaimDto["can"];
type Step = (claim: MockClaim, caller: MockCaller, at: string, role: ClaimRole) => MockResponse | null;

const later = (days: number) => new Date(new Date().getTime() + days * TIME_MS.day).toISOString();

const moveTo = (claim: MockClaim, status: MockClaim["status"], by: string, at: string, turn: ClaimRole | null, days: number = CLAIMS.responseDays) => {
    if (claim.status !== status) claim.history.push({ status, by, at });
    claim.status = status;
    claim.turn = turn ? { party: turn, deadline: later(days) } : null;
};

const attach = (claim: MockClaim, documentIds: readonly string[], by: string, at: string) => {
    const fresh = documentIds.filter((id) => !claim.evidence.some((item) => item.documentId === id));
    claim.evidence.push(...fresh.map((documentId) => ({ documentId, addedBy: by, addedAt: at })));
};

const foreign = (claim: MockClaim, documentIds: readonly string[]) => documentIds.some((id) => freightStore().documents.get(id)?.loadId !== claim.loadId);

const act = (path: string, claimId: string, caller: MockCaller, ability: Ability, version: number, key: string | null, step: Step): MockResponse => {
    const found = visibleClaim(caller, claimId);
    if (!found) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const { claim, role } = found;
    const done = () => ok(HTTP_STATUS.ok, toClaim(claim, caller, role));
    if (key && claim.keys.includes(key)) return done();
    if (!isOpenClaim(claim.status)) return fail(HTTP_STATUS.conflict, fillTemplate(messages.closed, { status: claim.status.toLowerCase() }), path);
    if (role === "observer") return fail(HTTP_STATUS.forbidden, messages.readOnly, path);
    if (version !== claim.version) {
        const last = claim.history[claim.history.length - 1];
        return fail(HTTP_STATUS.preconditionFailed, messages.changed, path, undefined, { changedBy: last?.by ?? null, changedAt: last?.at ?? null });
    }
    if (!toClaim(claim, caller, role).can[ability]) return fail(HTTP_STATUS.forbidden, ability === "decide" ? messages.financeOnly : messages.notTurn, path);
    const at = new Date().toISOString();
    const refused = step(claim, caller, at, role);
    if (refused) return refused;
    claim.version += 1;
    if (key) claim.keys.push(key);
    return done();
};

const release = (claim: MockClaim, caller: MockCaller) => {
    const load = freightStore().loads.get(claim.loadId);
    if (load) releaseLoad(load, claim, caller);
};

export const respondToClaim = withCaller(({ path, body }, { claimId }, caller) => {
    const input = respondToClaimSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const { body: text, documentIds, next, version, idempotencyKey } = input.data;
    return act(path, claimId, caller, "respond", version, idempotencyKey, (claim, who, at, role) => {
        if (foreign(claim, documentIds)) return fail(HTTP_STATUS.unprocessable, messages.unknownDocument, path);
        claim.responses.push({ id: nanoid(), author: who.user.name, role, body: text, documentIds, at });
        attach(claim, documentIds, who.user.name, at);
        if (role === "finance") {
            if (next) moveTo(claim, "AwaitingResponse", who.user.name, at, next);
        } else moveTo(claim, "UnderReview", who.user.name, at, "finance", CLAIMS.reviewDays);
        return null;
    });
});

export const addClaimEvidence = withCaller(({ path, body }, { claimId }, caller) => {
    const input = addClaimEvidenceSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    return act(path, claimId, caller, "addEvidence", input.data.version, null, (claim, who, at) => {
        if (foreign(claim, input.data.documentIds)) return fail(HTTP_STATUS.unprocessable, messages.unknownDocument, path);
        attach(claim, input.data.documentIds, who.user.name, at);
        return null;
    });
});

export const resolveClaim = withCaller(({ path, body }, { claimId }, caller) => {
    const input = resolveClaimSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const { decision, reason, version, idempotencyKey } = input.data;
    return act(path, claimId, caller, decision, version, idempotencyKey, (claim, who, at) => {
        const proposal = claim.proposal;
        if (!proposal) return fail(HTTP_STATUS.conflict, messages.noProposal, path);
        if (decision === "accept") {
            claim.decision = { outcome: "resolved", amountCents: proposal.amountCents, reasonCode: proposal.reasonCode, note: proposal.note, by: who.user.name, at };
            moveTo(claim, "Resolved", who.user.name, at, null);
            release(claim, who);
            return null;
        }
        claim.responses.push({ id: nanoid(), author: who.user.name, role: "claimant", body: reason ?? "", documentIds: [], at });
        claim.proposal = null;
        moveTo(claim, "UnderReview", who.user.name, at, "finance", CLAIMS.reviewDays);
        return null;
    });
});

export const decideClaim = withCaller(({ path, body }, { claimId }, caller) => {
    const input = decideClaimSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.amountRequired, path);
    const { outcome, amountCents, reasonCode, note, version, idempotencyKey } = input.data;
    return act(path, claimId, caller, "decide", version, idempotencyKey, (claim, who, at) => {
        if (outcome === "deny") {
            claim.decision = { outcome: "denied", amountCents: 0, reasonCode, note, by: who.user.name, at };
            claim.proposal = null;
            moveTo(claim, "Denied", who.user.name, at, null);
            release(claim, who);
            return null;
        }
        if (!amountCents || amountCents > claim.amountCents) return fail(HTTP_STATUS.unprocessable, fillTemplate(messages.overValue, { amount: formatMoney(claim.amountCents, CURRENCY) }), path);
        claim.proposal = { amountCents, reasonCode, note, by: who.user.name, at };
        moveTo(claim, "AwaitingResponse", who.user.name, at, "claimant");
        return null;
    });
});

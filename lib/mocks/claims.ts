import { format } from "date-fns";
import { customAlphabet } from "nanoid";
import { CLAIM_EVIDENCE, CLAIMS } from "@/lib/claims/constants";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { ClaimEligibilityDto } from "@/lib/contract/schemas";
import { LOAD_RECORD_COPY } from "@/lib/data/loads/record-copy";
import { MOCK_CLAIM_MESSAGES as messages } from "@/lib/data/mocks/claim-messages";
import { CURRENCY } from "@/lib/loads/constants";
import { claimantSide, holdLoad, subjectsFor, valueOf } from "@/lib/mocks/claim-money";
import { claimStore, claimsOn } from "@/lib/mocks/claim-store";
import { actsOn, deliveredAt, laneOf, partyOf, roleOf, toClaim, toRow, windowEnd } from "@/lib/mocks/claim-views";
import { visibleLoad, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import type { MockClaim, MockLoad } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { formatMoney } from "@/lib/utils/currency";
import { claimListQuerySchema, createClaimSchema } from "@/lib/validations/claims";
import { queryOf } from "@/lib/validations/freight";

const reference = customAlphabet("23456789ABCDEFGHJKLMNPQRSTUVWXYZ", CLAIMS.referenceLength);
const newest = (one: MockClaim, other: MockClaim) => Date.parse(other.filedAt) - Date.parse(one.filedAt);

export const visibleClaim = (caller: MockCaller, claimId: string) => {
    const claim = claimStore().claims.get(claimId);
    const role = claim ? roleOf(caller, claim) : null;
    return claim && role ? { claim, role } : null;
};

export const listClaims = withCaller(({ path }, _params, caller) => {
    const query = claimListQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    const { status, type, turn, load, cursor, limit = CLAIMS.pageSize } = query.data;
    const rows = [...claimStore().claims.values()].sort(newest).flatMap((claim) => {
        const role = roleOf(caller, claim);
        return role ? [toRow(claim, role)] : [];
    });
    const picked = rows.filter(
        (row) =>
            (!status || row.status === status) &&
            (!type || row.type === type) &&
            (!load || row.loadId.toLowerCase().includes(load.toLowerCase())) &&
            (!turn || (turn === "mine" ? row.turn?.mine === true : row.turn !== null && !row.turn.mine)),
    );
    const sorted = turn === "mine" ? [...picked].sort((one, other) => Date.parse(one.turn?.deadline ?? "") - Date.parse(other.turn?.deadline ?? "")) : picked;
    const offset = Number(cursor ?? 0) || 0;
    const next = offset + limit < sorted.length ? String(offset + limit) : null;
    return ok(HTTP_STATUS.ok, { items: sorted.slice(offset, offset + limit), total: sorted.length, nextCursor: next, checkedAt: new Date().toISOString() });
});

export const viewClaim = withCaller(({ path }, { claimId }, caller) => {
    const found = visibleClaim(caller, claimId);
    return found ? ok(HTTP_STATUS.ok, toClaim(found.claim, caller, found.role)) : fail(HTTP_STATUS.notFound, messages.missing, path);
});

const eligibilityOf = (load: MockLoad, caller: MockCaller, now: number): ClaimEligibilityDto | null => {
    const side = claimantSide(caller);
    const respondent = side === "shipper" ? load.carrier : side === "carrier" ? load.shipper : null;
    if (!side) return null;
    const delivered = deliveredAt(load);
    const ends = delivered ? windowEnd(delivered) : null;
    return {
        loadId: load.id,
        lane: laneOf(load),
        state: !delivered || !respondent ? "notDelivered" : ends && Date.parse(ends) < now ? "windowClosed" : "open",
        windowEndsAt: ends,
        maxAmountCents: valueOf(load, side),
        currency: CURRENCY,
        respondent: respondent ? partyOf(respondent) : null,
        subjects: subjectsFor(load, side, now),
        openClaims: claimsOn(load.id).flatMap((claim) => (claim.claimant === caller.organisation && claim.status !== "Resolved" && claim.status !== "Denied" ? [{ id: claim.id, itemId: claim.subject?.itemId ?? null }] : [])),
    };
};

export const claimEligibility = withCaller(({ path }, { loadId }, caller) => {
    const load = caller.staff ? null : visibleLoad(caller, loadId);
    const eligibility = load ? eligibilityOf(load, caller, new Date().getTime()) : null;
    return eligibility ? ok(HTTP_STATUS.ok, eligibility) : fail(HTTP_STATUS.notFound, messages.notParty, path);
});

export const createClaim = withCaller(({ path, body }, _params, caller) => {
    const store = claimStore();
    const input = createClaimSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const replay = store.created.get(input.data.idempotencyKey);
    const replayed = replay ? store.claims.get(replay) : undefined;
    if (replayed) return ok(HTTP_STATUS.created, toClaim(replayed, caller, "claimant"));
    if (caller.staff || !actsOn(caller)) return fail(HTTP_STATUS.forbidden, messages.notParty, path);

    const now = new Date().getTime();
    const load = visibleLoad(caller, input.data.loadId);
    const eligibility = load ? eligibilityOf(load, caller, now) : null;
    if (!load || !eligibility || !caller.organisation) return fail(HTTP_STATUS.notFound, messages.notParty, path);
    if (eligibility.state === "notDelivered" || !eligibility.respondent) return fail(HTTP_STATUS.conflict, messages.notDelivered, path);
    if (eligibility.state === "windowClosed" && eligibility.windowEndsAt && eligibility.lane.deliveredAt)
        return fail(HTTP_STATUS.conflict, fillTemplate(messages.windowClosed, { date: format(new Date(eligibility.windowEndsAt), CLAIMS.dayFormat), delivered: format(new Date(eligibility.lane.deliveredAt), CLAIMS.dayFormat) }), path);

    const subject = input.data.subjectId ? eligibility.subjects.find((item) => item.itemId === input.data.subjectId) : null;
    if (subject === undefined) return fail(HTTP_STATUS.unprocessable, messages.subject, path);
    const held = subject ? eligibility.openClaims.find((claim) => claim.itemId === subject.itemId) : undefined;
    if (held) return fail(HTTP_STATUS.conflict, fillTemplate(messages.disputed, { id: held.id }), path);
    const type = subject ? "billing" : input.data.type;
    const cap = subject?.amountCents ?? eligibility.maxAmountCents;
    if (input.data.amountCents > cap) return fail(HTTP_STATUS.unprocessable, fillTemplate(messages.overValue, { amount: formatMoney(cap, CURRENCY) }), path);

    const documents = input.data.documentIds.map((id) => freightStore().documents.get(id));
    if (documents.some((document) => !document || document.loadId !== load.id)) return fail(HTTP_STATUS.unprocessable, messages.unknownDocument, path);
    const missing = CLAIM_EVIDENCE[type].filter((kind) => !documents.some((document) => document?.type === kind));
    if (missing.length > 0) return fail(HTTP_STATUS.unprocessable, fillTemplate(messages.evidence, { missing: missing.map((kind) => LOAD_RECORD_COPY.documents.types[kind]).join(", ") }), path);

    const filedAt = new Date(now).toISOString();
    const claim: MockClaim = {
        id: `${CLAIMS.referencePrefix}${reference()}`,
        type,
        status: "Filed",
        loadId: load.id,
        claimant: caller.organisation,
        respondent: eligibility.respondent.id,
        amountCents: input.data.amountCents,
        description: input.data.description,
        subject,
        evidence: input.data.documentIds.map((documentId) => ({ documentId, addedBy: caller.user.name, addedAt: filedAt })),
        responses: [],
        turn: { party: "respondent", deadline: new Date(now + CLAIMS.responseDays * TIME_MS.day).toISOString() },
        proposal: null,
        decision: null,
        history: [{ status: "Filed", by: caller.user.name, at: filedAt }],
        filedBy: caller.user.name,
        filedAt,
        version: 1,
        keys: [input.data.idempotencyKey],
        restoreStatus: null,
    };
    store.claims.set(claim.id, claim);
    store.created.set(input.data.idempotencyKey, claim.id);
    holdLoad(load, claim, caller);
    return ok(HTTP_STATUS.created, toClaim(claim, caller, "claimant"));
});

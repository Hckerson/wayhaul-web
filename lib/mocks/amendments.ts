import { nanoid } from "nanoid";
import { HTTP_STATUS } from "@/lib/constants";
import { MOCK_AMENDMENT_TEXT } from "@/lib/data/mocks/amendments";
import { amendments, governingVersion, proposedStops, settle, statusOf } from "@/lib/mocks/amendment-store";
import { blockedReason, freeze, sideOf, toAmendment, visibleTo } from "@/lib/mocks/amendment-views";
import { FREIGHT_MESSAGES, recordEvent, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import type { MockAmendment, MockLoad, MockResponse } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { acceptAmendmentSchema, declineAmendmentSchema, withdrawAmendmentSchema } from "@/lib/validations/amendments";
import { signerMatches } from "@/lib/validations/load-board";

const { messages } = MOCK_AMENDMENT_TEXT;
const RATE_CONFIRMATION_BYTES = 96_000;

type Found = { ok: true; amendment: MockAmendment; load: MockLoad } | { ok: false; refusal: MockResponse };

const found = (caller: MockCaller, loadId: string, amendmentId: string, path: string): Found => {
    const load = freightStore().loads.get(loadId);
    const amendment = amendments().get(amendmentId);
    if (!load || amendment?.loadId !== loadId || !visibleTo(caller, load, amendment)) return { ok: false, refusal: fail(HTTP_STATUS.notFound, messages.missing, path) };
    settle(amendment, new Date().getTime());
    return { ok: true, amendment, load };
};

const answerable = ({ amendment }: { amendment: MockAmendment }, version: number, path: string, now: number) => {
    if (statusOf(amendment, now) !== "open" && amendment.status !== "pendingApproval") return fail(HTTP_STATUS.conflict, messages.closed, path);
    if (version !== amendment.version) return fail(HTTP_STATUS.preconditionFailed, messages.stale, path, undefined, { changedBy: null, changedAt: amendment.revisedAt === null ? null : new Date(amendment.revisedAt).toISOString() });
    return null;
};

const decide = (amendment: MockAmendment, load: MockLoad, outcome: "accepted" | "declined" | "withdrawn", caller: MockCaller, now: number, extra: { reason?: string; cancelledLoad?: boolean; signerName?: string; key?: string }) => {
    freeze(amendment, load);
    amendment.status = outcome;
    amendment.decision = { outcome, byName: caller.user.name, at: new Date(now).toISOString(), reason: extra.reason ?? null, cancelledLoad: extra.cancelledLoad ?? false, signerName: extra.signerName ?? null };
    if (extra.key) amendment.keys.push(extra.key);
};

const apply = (amendment: MockAmendment, load: MockLoad, caller: MockCaller, now: number) => {
    const { terms } = amendment;
    const at = new Date(now).toISOString();
    const equipment = terms.changes.flatMap((change) => (change.kind === "equipment" ? [change.to] : [])).at(-1);
    const po = terms.changes.flatMap((change) => (change.kind === "text" && change.id === "po" ? [change.to] : [])).at(-1);
    const charges = [
        ...load.charges,
        ...(terms.shipperDeltaCents ? [{ party: "shipper" as const, kind: "accessorial" as const, amountCents: terms.shipperDeltaCents, status: "agreed" as const }] : []),
        ...(terms.carrierDeltaCents ? [{ party: "carrier" as const, kind: "accessorial" as const, amountCents: terms.carrierDeltaCents, status: "agreed" as const }] : []),
    ];
    const weightLb = terms.changes.reduce((total, change) => total + (change.kind === "weight" ? change.deltaLb : 0), load.weightLb);
    Object.assign(load, { stops: proposedStops(load, terms), charges, weightLb, equipment: equipment ?? load.equipment, poNumber: po === undefined ? load.poNumber : po, version: load.version + 1, updatedAt: at, updatedBy: caller.user.name });
    const version = governingVersion(load.id) + 1;
    const id = nanoid();
    const fileName = fillTemplate(MOCK_AMENDMENT_TEXT.rateConfirmation, { load: load.id, version: String(version) });
    freightStore().documents.set(id, { id, loadId: load.id, type: "rateConfirmation", fileName, contentType: "application/pdf", sizeBytes: RATE_CONFIRMATION_BYTES, scanStatus: "clean", version, uploadedByName: caller.user.name, createdAt: at });
};

export const listAmendments = withCaller(({ path }, { loadId }, caller) => {
    const load = freightStore().loads.get(loadId);
    if (!load) return fail(HTTP_STATUS.notFound, FREIGHT_MESSAGES.loadMissing, path);
    const now = new Date().getTime();
    const shown = [...amendments().values()].filter((amendment) => amendment.loadId === loadId && visibleTo(caller, load, amendment));
    return ok(HTTP_STATUS.ok, shown.sort((first, second) => second.proposedAt - first.proposedAt).map((amendment) => toAmendment(amendment, load, caller, now)));
});

export const findAmendment = withCaller(({ path }, { loadId, amendmentId }, caller) => {
    const result = found(caller, loadId, amendmentId, path);
    return result.ok ? ok(HTTP_STATUS.ok, toAmendment(result.amendment, result.load, caller, new Date().getTime())) : result.refusal;
});

const repeat = (result: Found, key: string, caller: MockCaller) =>
    result.ok && result.amendment.keys.includes(key) ? ok(HTTP_STATUS.ok, toAmendment(result.amendment, result.load, caller, new Date().getTime())) : null;

export const acceptAmendment = withCaller(({ path, body }, { loadId, amendmentId }, caller) => {
    const input = acceptAmendmentSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const result = found(caller, loadId, amendmentId, path);
    if (!result.ok) return result.refusal;
    const done = repeat(result, input.data.idempotencyKey, caller);
    if (done) return done;
    if (!sideOf(caller, result.load).carrier) return fail(HTTP_STATUS.forbidden, messages.forbidden, path);
    const now = new Date().getTime();
    const refusal = answerable(result, input.data.version, path, now);
    if (refusal) return refusal;
    if (blockedReason(result.amendment, result.load, now)) return fail(HTTP_STATUS.unprocessable, messages.blocked, path);
    if (!signerMatches(input.data.signerName, caller.user.name)) return fail(HTTP_STATUS.unprocessable, messages.signer, path);
    decide(result.amendment, result.load, "accepted", caller, now, { signerName: input.data.signerName, key: input.data.idempotencyKey });
    apply(result.amendment, result.load, caller, now);
    return ok(HTTP_STATUS.ok, toAmendment(result.amendment, result.load, caller, now));
});

export const declineAmendment = withCaller(({ path, body }, { loadId, amendmentId }, caller) => {
    const input = declineAmendmentSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const result = found(caller, loadId, amendmentId, path);
    if (!result.ok) return result.refusal;
    const done = repeat(result, input.data.idempotencyKey, caller);
    if (done) return done;
    if (!sideOf(caller, result.load).carrier) return fail(HTTP_STATUS.forbidden, messages.forbidden, path);
    const now = new Date().getTime();
    const refusal = answerable(result, input.data.version, path, now);
    if (refusal) return refusal;
    const { amendment, load } = result;
    const release = input.data.cancelLoad && amendment.material;
    decide(amendment, load, "declined", caller, now, { reason: input.data.reason, cancelledLoad: release, key: input.data.idempotencyKey });
    const answer = toAmendment(amendment, load, caller, now);
    if (release) {
        const from = load.status;
        Object.assign(load, { status: "Posted", carrier: null, driver: null, truck: null, version: load.version + 1, updatedAt: new Date(now).toISOString(), updatedBy: caller.user.name });
        recordEvent(load.id, caller, { type: "statusChanged", category: "status", fromStatus: from, toStatus: "Posted", note: fillTemplate(MOCK_AMENDMENT_TEXT.released, { amendment: amendment.id }) });
    }
    return ok(HTTP_STATUS.ok, answer);
});

export const withdrawAmendment = withCaller(({ path, body }, { loadId, amendmentId }, caller) => {
    const input = withdrawAmendmentSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const result = found(caller, loadId, amendmentId, path);
    if (!result.ok) return result.refusal;
    const now = new Date().getTime();
    if (!toAmendment(result.amendment, result.load, caller, now).canWithdraw) return fail(HTTP_STATUS.forbidden, messages.withdraw, path);
    const refusal = answerable(result, input.data.version, path, now);
    if (refusal) return refusal;
    decide(result.amendment, result.load, "withdrawn", caller, now, { reason: input.data.reason });
    return ok(HTTP_STATUS.ok, toAmendment(result.amendment, result.load, caller, now));
});

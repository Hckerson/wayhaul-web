import { nanoid } from "nanoid";
import { can } from "@/lib/auth/capabilities";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { quoteRequestVersionDtoSchema, type LoadQuoteDto } from "@/lib/contract/schemas";
import { MOCK_SPEND_LIMITS } from "@/lib/data/mocks/imports";
import { MOCK_QUOTE_MESSAGES, MOCK_QUOTE_POLICY } from "@/lib/data/mocks/quote-requests";
import { CURRENCY } from "@/lib/loads/constants";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { laneMiles } from "@/lib/mocks/posting-quote";
import { approversFor, extrasOf, iso, postingDrafts } from "@/lib/mocks/posting-store";
import { deadlineOf, draftOf, notifyRequester, quoteRequests, toDeskItem, toDeskRequest } from "@/lib/mocks/quote-request-store";
import type { MockLoad, MockQuoteRequest, MockResponse } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryOf } from "@/lib/validations/freight";
import { declineQuoteSchema, priceQuoteSchema, quoteDeskQuerySchema } from "@/lib/validations/quote-requests";

const PERCENT = 100;
const forbidden = (path: string) => fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
const missing = (path: string) => fail(HTTP_STATUS.notFound, MOCK_QUOTE_MESSAGES.missing, path);
const desk = (caller: MockCaller) => can(caller.user.roles, "priceQuotes");

const stale = (path: string, { changedBy, changedAt }: MockQuoteRequest) =>
    fail(HTTP_STATUS.preconditionFailed, MOCK_QUOTE_MESSAGES.stale, path, undefined, { changedBy, changedAt: changedAt === null ? null : iso(changedAt) });

const answered = (request: MockQuoteRequest, caller: MockCaller, now: number, path: string) => {
    const view = toDeskRequest(request, caller, now);
    return view ? ok(HTTP_STATUS.ok, view) : missing(path);
};

const openFor = (requestId: string, version: number, caller: MockCaller, path: string, mustOwn: boolean) => {
    const request = quoteRequests().get(requestId);
    const load = request ? draftOf(request) : null;
    const refuse = (refusal: MockResponse) => ({ ok: false as const, refusal });
    if (!request || !load) return refuse(missing(path));
    if (request.status !== "requested" || load.status !== "Draft") return refuse(fail(HTTP_STATUS.conflict, MOCK_QUOTE_MESSAGES.closed, path));
    if (request.owner && request.owner.id !== caller.user.id) return refuse(fail(HTTP_STATUS.conflict, fillTemplate(MOCK_QUOTE_MESSAGES.claimed, { name: request.owner.name }), path));
    if (mustOwn && !request.owner) return refuse(fail(HTTP_STATUS.conflict, MOCK_QUOTE_MESSAGES.notYours, path));
    if (version !== request.version) return refuse(stale(path, request));
    return { ok: true as const, request, load };
};

export const quoteQueue = withCaller(({ path }, _params, caller) => {
    if (!desk(caller)) return forbidden(path);
    const query = quoteDeskQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { status = ["requested"], equipment, due } = query.data;
    const now = new Date().getTime();
    const shown = [...quoteRequests().values()].flatMap((request) => {
        const load = draftOf(request);
        if (!load) return [];
        const equipped = !equipment?.length || equipment.includes(load.equipment);
        if (!equipped || !status.some((wanted) => wanted === request.status)) return [];
        const item = toDeskItem(request, load, caller, now);
        const today = deadlineOf(request) - now < TIME_MS.day;
        return due === "overdue" && !item.overdue ? [] : due === "today" && !today ? [] : [item];
    });
    return ok(HTTP_STATUS.ok, shown.sort((first, second) => Date.parse(first.deadline) - Date.parse(second.deadline)));
});

export const quoteRequest = withCaller(({ path }, { requestId }, caller) => {
    if (!desk(caller)) return forbidden(path);
    const request = quoteRequests().get(requestId);
    const view = request ? toDeskRequest(request, caller, new Date().getTime()) : null;
    return view ? ok(HTTP_STATUS.ok, view) : missing(path);
});

const claimHandler = (claiming: boolean) =>
    withCaller(({ path, body }, { requestId }, caller) => {
        if (!desk(caller)) return forbidden(path);
        const input = quoteRequestVersionDtoSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
        const open = openFor(requestId, input.data.version, caller, path, !claiming);
        if (!open.ok) return open.refusal;
        open.request.owner = claiming ? { id: caller.user.id, name: caller.user.name } : null;
        open.request.version += 1;
        return answered(open.request, caller, new Date().getTime(), path);
    });

export const claimQuoteRequest = claimHandler(true);
export const releaseQuoteRequest = claimHandler(false);

const quoteFor = (load: MockLoad, request: MockQuoteRequest, priceCents: number, hours: number, now: number): LoadQuoteDto => {
    const limit = MOCK_SPEND_LIMITS[request.requestedBy] ?? null;
    const required = limit !== null && priceCents > limit;
    return {
        id: `cq_${nanoid()}`,
        price: { totalCents: priceCents, currency: CURRENCY, pending: false, parts: [{ kind: "linehaul", amountCents: priceCents, status: "agreed" }] },
        miles: Math.round(laneMiles(load)),
        confidence: "high",
        validUntil: iso(now + hours * TIME_MS.hour),
        approval: { required, limitCents: limit, approvers: required ? approversFor(load.shipper, request.requestedBy) : [] },
    };
};

const closing = (request: MockQuoteRequest, caller: MockCaller, key: string, now: number) => ({
    answeredBy: caller.user.name,
    answeredAt: now,
    owner: null,
    version: request.version + 1,
    keys: [...request.keys, key],
});

const repeat = (requestId: string, key: string, caller: MockCaller) => {
    const request = quoteRequests().get(requestId);
    return request?.keys.includes(key) ? answered(request, caller, new Date().getTime(), "") : null;
};

export const priceQuoteRequest = withCaller(({ path, body }, { requestId }, caller) => {
    if (!desk(caller)) return forbidden(path);
    const input = priceQuoteSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { version, shipperPriceCents, carrierPayCents, validityHours, accessorials, idempotencyKey } = input.data;
    const done = repeat(requestId, idempotencyKey, caller);
    if (done) return done;
    const open = openFor(requestId, version, caller, path, true);
    if (!open.ok) return open.refusal;
    const { marginFloorPercent: floor, validityCapHours: cap } = MOCK_QUOTE_POLICY;
    if (((shipperPriceCents - carrierPayCents) / shipperPriceCents) * PERCENT < floor) return fail(HTTP_STATUS.unprocessable, fillTemplate(MOCK_QUOTE_MESSAGES.floor, { floor: String(floor) }), path);
    if (validityHours > cap) return fail(HTTP_STATUS.unprocessable, fillTemplate(MOCK_QUOTE_MESSAGES.cap, { hours: String(cap) }), path);

    const now = new Date().getTime();
    const { request, load } = open;
    const quote = quoteFor(load, request, shipperPriceCents, validityHours, now);
    postingDrafts().set(load.id, { ...extrasOf(load), quote });
    const answer = { status: "priced", quote, carrierPayCents, accessorials: accessorials || null, ...closing(request, caller, idempotencyKey, now) } satisfies Partial<MockQuoteRequest>;
    Object.assign(request, answer);
    notifyRequester(request, "quotePriced", now);
    return answered(request, caller, now, path);
});

export const declineQuoteRequest = withCaller(({ path, body }, { requestId }, caller) => {
    if (!desk(caller)) return forbidden(path);
    const input = declineQuoteSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const done = repeat(requestId, input.data.idempotencyKey, caller);
    if (done) return done;
    const open = openFor(requestId, input.data.version, caller, path, true);
    if (!open.ok) return open.refusal;

    const now = new Date().getTime();
    const { request } = open;
    const { reason: declineReason, message: declineMessage, idempotencyKey } = input.data;
    const answer = { status: "declined", declineReason, declineMessage, ...closing(request, caller, idempotencyKey, now) } satisfies Partial<MockQuoteRequest>;
    Object.assign(request, answer);
    notifyRequester(request, "quoteDeclined", now);
    return answered(request, caller, now, path);
});


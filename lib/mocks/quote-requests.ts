import { nanoid } from "nanoid";
import { can } from "@/lib/auth/capabilities";
import { HTTP_STATUS } from "@/lib/constants";
import { quoteRequestVersionDtoSchema } from "@/lib/contract/schemas";
import { MOCK_POSTING } from "@/lib/data/mocks/posting";
import { MOCK_QUOTE_MESSAGES } from "@/lib/data/mocks/quote-requests";
import { FREIGHT_MESSAGES, staleLoad, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { extrasOf, ownDraft, postingDrafts } from "@/lib/mocks/posting-store";
import { quoteRequests, statusOf, toShipperView } from "@/lib/mocks/quote-request-store";
import type { MockQuoteRequest } from "@/lib/types";
import { createQuoteRequestSchema } from "@/lib/validations/quote-requests";

const { messages } = MOCK_POSTING;

const draftFor = (caller: MockCaller, draftId: string) => {
    quoteRequests();
    const load = ownDraft(caller, draftId);
    return load && can(caller.user.roles, "postLoads") ? load : null;
};

const requestsOf = (draftId: string) =>
    [...quoteRequests().values()].filter((request) => request.draftId === draftId).sort((first, second) => second.requestedAt - first.requestedAt);

export const draftQuoteRequests = withCaller(({ path }, { draftId }, caller) => {
    if (!draftFor(caller, draftId)) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const now = new Date().getTime();
    return ok(HTTP_STATUS.ok, requestsOf(draftId).map((request) => toShipperView(request, now)));
});

export const requestCustomQuote = withCaller(({ path, body }, { draftId }, caller) => {
    const input = createQuoteRequestSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const now = new Date().getTime();
    const repeated = requestsOf(draftId).find((request) => request.keys.includes(input.data.idempotencyKey));
    if (repeated) return ok(HTTP_STATUS.created, toShipperView(repeated, now));

    const load = draftFor(caller, draftId);
    if (!load) return fail(HTTP_STATUS.notFound, messages.missing, path);
    if (load.status !== "Draft") return fail(HTTP_STATUS.conflict, messages.notDraft, path);
    if (input.data.version !== load.version) return staleLoad(path, messages.stale, load);
    const extras = extrasOf(load);
    if (!extras.freight) return fail(HTTP_STATUS.unprocessable, messages.incomplete, path);
    if (requestsOf(draftId).some((request) => statusOf(request, now) === "requested")) return fail(HTTP_STATUS.conflict, MOCK_QUOTE_MESSAGES.open, path);

    const request: MockQuoteRequest = {
        id: `cqr_${nanoid()}`,
        draftId,
        requestedBy: caller.user.email.toLowerCase(),
        reason: input.data.reason,
        instantConfidence: extras.quote?.confidence ?? null,
        note: input.data.note || null,
        requestedAt: now,
        status: "requested",
        owner: null,
        version: 1,
        quote: null,
        carrierPayCents: null,
        accessorials: null,
        declineReason: null,
        declineMessage: null,
        answeredBy: null,
        answeredAt: null,
        changedBy: null,
        changedAt: null,
        keys: [input.data.idempotencyKey],
    };
    quoteRequests().set(request.id, request);
    return ok(HTTP_STATUS.created, toShipperView(request, now));
});

export const withdrawQuoteRequest = withCaller(({ path, body }, { draftId, requestId }, caller) => {
    const input = quoteRequestVersionDtoSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const load = draftFor(caller, draftId);
    const request = quoteRequests().get(requestId);
    if (!load || request?.draftId !== draftId) return fail(HTTP_STATUS.notFound, MOCK_QUOTE_MESSAGES.missing, path);
    const now = new Date().getTime();
    const status = statusOf(request, now);
    if (status !== "requested" && status !== "priced") return fail(HTTP_STATUS.conflict, MOCK_QUOTE_MESSAGES.closed, path);
    if (input.data.version !== request.version) return fail(HTTP_STATUS.preconditionFailed, MOCK_QUOTE_MESSAGES.stale, path);

    const extras = extrasOf(load);
    if (request.quote && extras.quote?.id === request.quote.id) postingDrafts().set(load.id, { ...extras, quote: null });
    Object.assign(request, { status: "withdrawn", owner: null, version: request.version + 1 } satisfies Partial<MockQuoteRequest>);
    return ok(HTTP_STATUS.ok, toShipperView(request, now));
});

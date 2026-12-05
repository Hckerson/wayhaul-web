import { TIME_MS } from "@/lib/constants";
import type { NotificationDto, QuoteAnswerDto, QuoteDeskItemDto, QuoteDeskRequestDto, QuoteRequestDto, StopPlaceDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_QUOTE_POLICY } from "@/lib/data/mocks/quote-requests";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { laneMiles } from "@/lib/mocks/posting-quote";
import { extrasOf, iso } from "@/lib/mocks/posting-store";
import { seedQuoteRequests } from "@/lib/mocks/quote-request-seed";
import { mockStore } from "@/lib/mocks/store";
import type { MockLoad, MockQuoteRequest, MockStop } from "@/lib/types";

const holder = globalThis as typeof globalThis & { haulrQuoteRequests?: Map<string, MockQuoteRequest> };

export const quoteRequests = () => (holder.haulrQuoteRequests ??= seedQuoteRequests());

export const draftOf = (request: MockQuoteRequest) => freightStore().loads.get(request.draftId) ?? null;

export const deadlineOf = ({ requestedAt }: MockQuoteRequest) => requestedAt + MOCK_QUOTE_POLICY.responseHours * TIME_MS.hour;

export const statusOf = (request: MockQuoteRequest, now: number): QuoteRequestDto["status"] => {
    const load = draftOf(request);
    if (request.status !== "priced" || !request.quote || !load) return request.status;
    if (extrasOf(load).quote?.id !== request.quote.id) return "void";
    if (load.status !== "Draft") return "accepted";
    return Date.parse(request.quote.validUntil) <= now ? "lapsed" : "priced";
};

const overdue = (request: MockQuoteRequest, now: number) => request.status === "requested" && now > deadlineOf(request);

const isoOrNull = (moment: number | null) => (moment === null ? null : iso(moment));

export const toShipperView = (request: MockQuoteRequest, now: number): QuoteRequestDto => ({
    id: request.id,
    draftId: request.draftId,
    status: statusOf(request, now),
    reason: request.reason,
    note: request.note,
    requestedAt: iso(request.requestedAt),
    deadline: iso(deadlineOf(request)),
    overdue: overdue(request, now),
    quote: request.quote,
    accessorials: request.accessorials,
    declineReason: request.declineReason,
    declineMessage: request.declineMessage,
    answeredAt: isoOrNull(request.answeredAt),
    version: request.version,
});

const placeOf = ({ facility, type, windowStart, windowEnd }: MockStop): StopPlaceDto => {
    const { city, region, timeZone } = MOCK_FACILITIES[facility];
    return { type, city, region, windowStart, windowEnd, timeZone };
};

export const toDeskItem = (request: MockQuoteRequest, load: MockLoad, caller: MockCaller, now: number): QuoteDeskItemDto => ({
    id: request.id,
    draftId: request.draftId,
    status: statusOf(request, now),
    reason: request.reason,
    shipper: { id: load.shipper, name: MOCK_ORGANISATIONS[load.shipper].name },
    origin: placeOf(load.stops[0]),
    destination: placeOf(load.stops[load.stops.length - 1]),
    equipment: load.equipment,
    requestedAt: iso(request.requestedAt),
    deadline: iso(deadlineOf(request)),
    overdue: overdue(request, now),
    owner: request.owner ? { ...request.owner, mine: request.owner.id === caller.user.id } : null,
    version: request.version,
});

const answerOf = (request: MockQuoteRequest): QuoteAnswerDto | null =>
    request.answeredBy && request.answeredAt !== null
        ? {
              shipperPriceCents: request.quote?.price.totalCents ?? null,
              carrierPayCents: request.carrierPayCents,
              validUntil: request.quote?.validUntil ?? null,
              accessorials: request.accessorials,
              declineReason: request.declineReason,
              declineMessage: request.declineMessage,
              answeredBy: request.answeredBy,
              answeredAt: iso(request.answeredAt),
          }
        : null;

export const toDeskRequest = (request: MockQuoteRequest, caller: MockCaller, now: number): QuoteDeskRequestDto | null => {
    const load = draftOf(request);
    const freight = load ? extrasOf(load).freight : null;
    if (!load || !freight) return null;
    const stops = load.stops.map(placeOf);
    const { note, instantConfidence, changedBy } = request;
    const answer = answerOf(request);
    const miles = Math.round(laneMiles(load));
    return { ...toDeskItem(request, load, caller, now), stops, freight, note, miles, instantConfidence, changedBy, changedAt: isoOrNull(request.changedAt), answer, policy: MOCK_QUOTE_POLICY };
};

export const notifyRequester = (request: MockQuoteRequest, event: NotificationDto["event"], now: number) => {
    const userId = mockStore().users.get(request.requestedBy)?.id;
    if (!userId) return;
    const id = `ntf_${request.id}_${request.version}`;
    freightStore().notifications.set(id, { id, userId, event, loadId: request.draftId, exportId: null, createdAt: iso(now), readAt: null });
};

export const noteDraftChange = (draftId: string, by: string, now: number) =>
    quoteRequests().forEach((request) => {
        if (request.draftId !== draftId || request.status !== "requested") return;
        Object.assign(request, { changedBy: by, changedAt: now, version: request.version + 1 });
    });

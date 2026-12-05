import { nanoid } from "nanoid";
import { HTTP_STATUS } from "@/lib/constants";
import type { SavedSearchDto } from "@/lib/contract/schemas";
import { MOCK_SAVED_MESSAGES as messages, MOCK_VERIFIED_PHONES } from "@/lib/data/mocks/saved";
import { queryOfText } from "@/lib/load-board/search";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { boardCarrier, boardMatches } from "@/lib/mocks/load-board";
import { postedAt } from "@/lib/mocks/load-views";
import { savedStore, searchesOf } from "@/lib/mocks/saved-store";
import { SAVED } from "@/lib/saved/constants";
import type { MockResponse, MockSavedSearch } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { savedSearchCreateSchema, savedSearchDeleteSchema, savedSearchUpdateSchema } from "@/lib/validations/saved";

const searcher = (caller: MockCaller) => {
    const carrier = boardCarrier(caller);
    return carrier ? { carrier, owner: caller.user.id } : null;
};

const newMatches = (search: MockSavedSearch, carrier: string) => {
    const since = Date.parse(search.lastViewedAt);
    const loads = freightStore().loads;
    return (boardMatches(queryOfText(search.query), carrier)?.items ?? []).filter(({ loadId }) => {
        const load = loads.get(loadId);
        return load !== undefined && Date.parse(postedAt(load)) > since;
    }).length;
};

const toSearch = (search: MockSavedSearch, carrier: string): SavedSearchDto => ({
    id: search.id,
    name: search.name,
    query: search.query,
    alert: { ...search.alert, channels: [...search.alert.channels] },
    newMatches: newMatches(search, carrier),
    lastViewedAt: search.lastViewedAt,
    createdAt: search.createdAt,
    version: search.version,
});

const refusal = (owner: string, fields: Pick<MockSavedSearch, "name" | "alert">, path: string, except?: string): MockResponse | null => {
    const wanted = fields.name.trim().toLowerCase();
    if (searchesOf(owner).some(({ id, name }) => id !== except && name.toLowerCase() === wanted)) return fail(HTTP_STATUS.unprocessable, messages.duplicate, path);
    if (!fields.alert.paused && fields.alert.channels.length === 0) return fail(HTTP_STATUS.unprocessable, messages.channel, path);
    if (fields.alert.channels.includes("sms") && !MOCK_VERIFIED_PHONES.has(owner)) return fail(HTTP_STATUS.unprocessable, messages.sms, path);
    return null;
};

const ownSearch = (caller: MockCaller, searchId: string) => {
    const found = searcher(caller);
    const search = savedStore().get(searchId);
    return found && search && search.owner === found.owner ? { ...found, search } : null;
};

export const listSavedSearches = withCaller(({ path }, _params, caller) => {
    const found = searcher(caller);
    if (!found) return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
    const items = searchesOf(found.owner)
        .sort((one, other) => Date.parse(other.createdAt) - Date.parse(one.createdAt))
        .map((search) => toSearch(search, found.carrier));
    return ok(HTTP_STATUS.ok, { items, limit: SAVED.searchLimit, smsAvailable: MOCK_VERIFIED_PHONES.has(found.owner), checkedAt: new Date().toISOString() });
});

export const createSavedSearch = withCaller(({ path, body }, _params, caller) => {
    const found = searcher(caller);
    if (!found) return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
    const input = savedSearchCreateSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { name, query, channels, frequency, idempotencyKey } = input.data;
    const mine = searchesOf(found.owner);
    const repeat = mine.find(({ keys }) => keys.includes(idempotencyKey));
    if (repeat) return ok(HTTP_STATUS.ok, toSearch(repeat, found.carrier));
    if (mine.length >= SAVED.searchLimit) return fail(HTTP_STATUS.conflict, fillTemplate(messages.limit, { limit: String(SAVED.searchLimit) }), path);
    const alert = { channels, frequency, paused: false, pausedUntil: null };
    const refused = refusal(found.owner, { name, alert }, path);
    if (refused) return refused;

    const at = new Date().toISOString();
    const search: MockSavedSearch = { id: `ss_${nanoid()}`, owner: found.owner, name, query, alert, lastViewedAt: at, createdAt: at, version: 1, keys: [idempotencyKey] };
    savedStore().set(search.id, search);
    return ok(HTTP_STATUS.created, toSearch(search, found.carrier));
});

export const updateSavedSearch = withCaller(({ path, body }, { searchId }, caller) => {
    const found = ownSearch(caller, searchId);
    if (!found) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const input = savedSearchUpdateSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { search, owner, carrier } = found;
    const { version, name = search.name, query = search.query, channels = search.alert.channels, frequency = search.alert.frequency, paused = search.alert.paused, pausedUntil } = input.data;
    if (version !== search.version) return fail(HTTP_STATUS.preconditionFailed, messages.changed, path);
    const alert = { channels, frequency, paused, pausedUntil: paused ? (pausedUntil === undefined ? search.alert.pausedUntil : pausedUntil) : null };
    const refused = refusal(owner, { name, alert }, path, search.id);
    if (refused) return refused;

    Object.assign(search, { name, query, alert, version: search.version + 1 });
    return ok(HTTP_STATUS.ok, toSearch(search, carrier));
});

export const deleteSavedSearch = withCaller(({ path, body }, { searchId }, caller) => {
    const found = ownSearch(caller, searchId);
    if (!found) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const input = savedSearchDeleteSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    if (input.data.version !== found.search.version) return fail(HTTP_STATUS.preconditionFailed, messages.changed, path);
    savedStore().delete(found.search.id);
    return ok(HTTP_STATUS.ok, { id: found.search.id });
});

export const viewSavedSearch = withCaller(({ path }, { searchId }, caller) => {
    const found = ownSearch(caller, searchId);
    if (!found) return fail(HTTP_STATUS.notFound, messages.missing, path);
    found.search.lastViewedAt = new Date().toISOString();
    return ok(HTTP_STATUS.ok, toSearch(found.search, found.carrier));
});

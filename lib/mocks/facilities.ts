import { nanoid } from "nanoid";
import { HTTP_STATUS } from "@/lib/constants";
import type { FacilityDto, FacilityInputDto } from "@/lib/contract/schemas";
import { MOCK_GEOCODE } from "@/lib/data/mocks/facility-details";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { activeLoadsAt, facilityDetails, geocodeOf, loadsAt, toFacility, toOption, validZone } from "@/lib/mocks/facility-store";
import { withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok, playScenario } from "@/lib/mocks/http";
import type { MockResponse } from "@/lib/types";
import { facilityArchiveSchema, facilityInputSchema, facilityListQuerySchema, facilityUpdateSchema, facilityVersionSchema, geocodeQuerySchema } from "@/lib/validations/facilities";
import { queryOf } from "@/lib/validations/freight";

const { messages } = MOCK_GEOCODE;
const iso = (instant: number) => new Date(instant).toISOString();

const scoped = (caller: MockCaller, path: string, run: (organisation: string, now: number) => MockResponse): MockResponse =>
    caller.organisation ? run(caller.organisation, new Date().getTime()) : fail(HTTP_STATUS.forbidden, messages.invalid, path);

const owned = (organisation: string, facilityId: string) => (MOCK_FACILITIES[facilityId]?.organisation === organisation ? facilityId : null);

const stale = (facilityId: string, path: string) => {
    const detail = facilityDetails().get(facilityId);
    return fail(HTTP_STATUS.preconditionFailed, messages.stale, path, undefined, { changedBy: detail?.updatedBy ?? null, changedAt: iso(detail?.updatedAt ?? 0) });
};

interface Placed {
    latitude: number;
    longitude: number;
    geocode: FacilityDto["geocode"];
}

type Resolved = { ok: true; place: Placed } | { ok: false; error: MockResponse };

const placeFor = (input: FacilityInputDto, path: string): Resolved => {
    if (!validZone(input.timeZone)) return { ok: false, error: fail(HTTP_STATUS.unprocessable, messages.invalid, path) };
    if (input.pin) return { ok: true, place: { ...input.pin, geocode: "manual" } };
    if (input.postalCode === MOCK_GEOCODE.outagePostalCode) return { ok: false, error: playScenario({ kind: "unavailable" }, path) ?? fail(HTTP_STATUS.serviceUnavailable, messages.invalid, path) };
    const found = geocodeOf(input.city, input.region);
    return found ? { ok: true, place: { latitude: found.latitude, longitude: found.longitude, geocode: "verified" } } : { ok: false, error: fail(HTTP_STATUS.unprocessable, messages.unverifiable, path) };
};

const write = (facilityId: string, organisation: string, input: FacilityInputDto, place: Placed, by: string, now: number) => {
    const { name, line1, city, region, postalCode, timeZone } = input;
    MOCK_FACILITIES[facilityId] = { organisation, name, line1, city, region, postalCode, timeZone, latitude: place.latitude, longitude: place.longitude };
    const previous = facilityDetails().get(facilityId);
    facilityDetails().set(facilityId, {
        version: (previous?.version ?? 0) + 1,
        facilityType: input.facilityType,
        geocode: place.geocode,
        archived: previous?.archived ?? false,
        hours: input.hours,
        appointment: input.appointment,
        instructions: input.instructions,
        contacts: input.contacts.map((contact) => ({ ...contact, id: `ct_${nanoid(6)}` })),
        updatedAt: now,
        updatedBy: by,
    });
};

export const listFacilities = withCaller(({ path }, _params, caller) =>
    scoped(caller, path, (organisation) => {
        const query = facilityListQuerySchema.safeParse(queryOf(path));
        if (!query.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
        const { type, city, archived } = query.data;
        const items = Object.keys(MOCK_FACILITIES)
            .filter((id) => MOCK_FACILITIES[id].organisation === organisation)
            .map(toOption)
            .filter((option) => option.archived === (archived === "true"))
            .filter((option) => !type || option.facilityType === type || option.facilityType === "both")
            .filter((option) => !city || option.city.toLowerCase() === city.toLowerCase())
            .sort((first, second) => first.name.localeCompare(second.name));
        return ok(HTTP_STATUS.ok, items);
    }),
);

export const findFacility = withCaller(({ path }, { facilityId }, caller) =>
    scoped(caller, path, (organisation) => (owned(organisation, facilityId) ? ok(HTTP_STATUS.ok, toFacility(facilityId)) : fail(HTTP_STATUS.notFound, messages.missing, path))),
);

export const geocodeAddress = withCaller(({ path }, _params, caller) =>
    scoped(caller, path, () => {
        const query = geocodeQuerySchema.safeParse(queryOf(path));
        if (!query.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
        if (query.data.postalCode === MOCK_GEOCODE.outagePostalCode) return playScenario({ kind: "unavailable" }, path) ?? fail(HTTP_STATUS.badRequest, messages.invalid, path);
        const found = geocodeOf(query.data.city, query.data.region);
        return ok(HTTP_STATUS.ok, found ? { verified: true, ...found } : { verified: false, latitude: null, longitude: null, timeZone: null });
    }),
);

export const createFacility = withCaller(({ path, body }, _params, caller) =>
    scoped(caller, path, (organisation, now) => {
        const input = facilityInputSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
        const resolved = placeFor(input.data, path);
        if (!resolved.ok) return resolved.error;
        const facilityId = `fac_${nanoid(8)}`;
        write(facilityId, organisation, input.data, resolved.place, caller.user.name, now);
        return ok(HTTP_STATUS.created, toFacility(facilityId));
    }),
);

export const updateFacility = withCaller(({ path, body }, { facilityId }, caller) =>
    scoped(caller, path, (organisation, now) => {
        if (!owned(organisation, facilityId)) return fail(HTTP_STATUS.notFound, messages.missing, path);
        const input = facilityUpdateSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
        const { version, ...fields } = input.data;
        if (version !== facilityDetails().get(facilityId)?.version) return stale(facilityId, path);
        const current = MOCK_FACILITIES[facilityId];
        const unchanged = !fields.pin && current.line1 === fields.line1 && current.city === fields.city && current.region === fields.region;
        const kept: Resolved = { ok: true, place: { latitude: current.latitude, longitude: current.longitude, geocode: facilityDetails().get(facilityId)?.geocode ?? "verified" } };
        const resolved = unchanged && validZone(fields.timeZone) ? kept : placeFor(fields, path);
        if (!resolved.ok) return resolved.error;
        write(facilityId, organisation, fields, resolved.place, caller.user.name, now);
        return ok(HTTP_STATUS.ok, toFacility(facilityId));
    }),
);

export const archiveFacility = withCaller(({ path, body }, { facilityId }, caller) =>
    scoped(caller, path, (organisation, now) => {
        if (!owned(organisation, facilityId)) return fail(HTTP_STATUS.notFound, messages.missing, path);
        const input = facilityArchiveSchema.safeParse(body);
        const detail = facilityDetails().get(facilityId);
        if (!input.success || !detail) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
        if (input.data.version !== detail.version) return stale(facilityId, path);
        Object.assign(detail, { archived: input.data.archived, version: detail.version + 1, updatedAt: now, updatedBy: caller.user.name });
        return ok(HTTP_STATUS.ok, toFacility(facilityId));
    }),
);

export const removeFacility = withCaller(({ path, body }, { facilityId }, caller) =>
    scoped(caller, path, (organisation) => {
        if (!owned(organisation, facilityId)) return fail(HTTP_STATUS.notFound, messages.missing, path);
        const input = facilityVersionSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
        if (input.data.version !== facilityDetails().get(facilityId)?.version) return stale(facilityId, path);
        if (loadsAt(facilityId) > 0 || activeLoadsAt(facilityId) > 0) return fail(HTTP_STATUS.conflict, messages.used, path);
        facilityDetails().delete(facilityId);
        Reflect.deleteProperty(MOCK_FACILITIES, facilityId);
        return ok(HTTP_STATUS.ok, { facilityId });
    }),
);

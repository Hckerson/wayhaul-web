import { nanoid } from "nanoid";
import { MOCK_TOWNS } from "@/lib/data/mocks/towns";
import { HUBS } from "@/lib/data/home/hubs";
import type { FacilityDto, FacilityOptionDto } from "@/lib/contract/schemas";
import { MOCK_DEFAULT_APPOINTMENT, MOCK_DEFAULT_HOURS, MOCK_FACILITY_SEEDS, MOCK_GEOCODE, MOCK_REGION_ZONES } from "@/lib/data/mocks/facility-details";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { freightStore } from "@/lib/mocks/freight-store";
import type { LoadStatus, MockFacilityDetail } from "@/lib/types";
import { UI_LOCALE } from "@/lib/ui/constants";

const MOVING: ReadonlySet<LoadStatus> = new Set(["PendingApproval", "Posted", "Booked", "Dispatched", "AtPickup", "InTransit", "AtDelivery", "OnHold"]);

const holder = globalThis as typeof globalThis & { haulrFacilityDetails?: Map<string, MockFacilityDetail> };

const seedOf = (id: string, now: number): MockFacilityDetail => {
    const seed = MOCK_FACILITY_SEEDS[id];
    return {
        version: 1,
        facilityType: seed?.facilityType ?? "both",
        geocode: "verified",
        archived: false,
        hours: MOCK_DEFAULT_HOURS.map((day) => ({ ...day, ranges: [...day.ranges] })),
        appointment: seed?.appointment ?? MOCK_DEFAULT_APPOINTMENT,
        instructions: seed?.instructions ?? null,
        contacts: (seed?.contacts ?? []).map((contact) => ({ ...contact, id: `ct_${nanoid(6)}` })),
        updatedAt: now,
        updatedBy: null,
    };
};

export const facilityDetails = () => {
    const details = (holder.haulrFacilityDetails ??= new Map());
    const now = new Date().getTime();
    Object.keys(MOCK_FACILITIES).forEach((id) => {
        if (!details.has(id)) details.set(id, seedOf(id, now));
    });
    return details;
};

export const activeLoadsAt = (facilityId: string) =>
    [...freightStore().loads.values()].filter((load) => MOVING.has(load.status) && load.stops.some((stop) => stop.facility === facilityId)).length;

export const loadsAt = (facilityId: string) => [...freightStore().loads.values()].filter((load) => load.stops.some((stop) => stop.facility === facilityId)).length;

export const toOption = (id: string): FacilityOptionDto => {
    const { name, city, region, line1, postalCode, timeZone } = MOCK_FACILITIES[id];
    const detail = facilityDetails().get(id);
    return {
        id,
        name,
        city,
        region,
        line1,
        postalCode,
        timeZone,
        facilityType: detail?.facilityType ?? "both",
        archived: detail?.archived ?? false,
        geocode: detail?.geocode ?? "verified",
        hours: detail?.hours ?? [...MOCK_DEFAULT_HOURS],
    };
};

export const toFacility = (id: string): FacilityDto => {
    const { latitude, longitude } = MOCK_FACILITIES[id];
    const detail = facilityDetails().get(id) ?? seedOf(id, new Date().getTime());
    return {
        ...toOption(id),
        version: detail.version,
        latitude,
        longitude,
        appointment: detail.appointment,
        instructions: detail.instructions,
        contacts: detail.contacts,
        activeLoads: activeLoadsAt(id),
        updatedAt: new Date(detail.updatedAt).toISOString(),
        updatedBy: detail.updatedBy,
    };
};

const sameName = (first: string, second: string) => first.trim().toLowerCase() === second.trim().toLowerCase();

const zoneOf = (region: string, longitude: number) => MOCK_REGION_ZONES[region.trim().toUpperCase()] ?? (longitude < -114.5 ? "America/Los_Angeles" : longitude < -102 ? "America/Denver" : longitude < -87.5 ? "America/Chicago" : MOCK_GEOCODE.easternZone);

export const geocodeOf = (city: string, region: string) => {
    const wanted = `${city.trim()}, ${region.trim()}`;
    const found = [...HUBS, ...MOCK_TOWNS].find((place) => sameName(place.name, wanted));
    return found ? { latitude: found.lat, longitude: found.lon, timeZone: zoneOf(region, found.lon) } : null;
};

export const validZone = (timeZone: string) => {
    try {
        return Intl.DateTimeFormat(UI_LOCALE, { timeZone }).resolvedOptions().timeZone.length > 0;
    } catch {
        return false;
    }
};

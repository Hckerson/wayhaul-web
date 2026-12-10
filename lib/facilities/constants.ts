import type { FacilityDay, FacilityType } from "@/lib/types";

export const FACILITY_TYPES = ["pickup", "delivery", "both"] as const satisfies readonly FacilityType[];

export const FACILITY_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const satisfies readonly FacilityDay[];

export const FACILITY = {
    name: 80,
    line1: 120,
    city: 80,
    region: 3,
    postalCode: 10,
    instructions: 1_000,
    contacts: 5,
    contactField: 80,
    phone: 30,
    rangesPerDay: 2,
    leadHours: 168,
    time: /^([01]\d|2[0-3]):[0-5]\d$/,
    zonePrefix: "America/",
    defaultZone: "America/Chicago",
    coordinateDecimals: 5,
    geocodeMinCity: 2,
} as const;

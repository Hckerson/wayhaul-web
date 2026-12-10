import type { FacilityAppointmentDto, FacilityHoursDto } from "@/lib/contract/schemas";
import type { FacilityType } from "@/lib/types";

const WEEKDAY = [{ opens: "06:00", closes: "18:00" }];

export const MOCK_DEFAULT_HOURS: readonly FacilityHoursDto[] = [
    { day: "mon", ranges: WEEKDAY },
    { day: "tue", ranges: WEEKDAY },
    { day: "wed", ranges: WEEKDAY },
    { day: "thu", ranges: WEEKDAY },
    { day: "fri", ranges: WEEKDAY },
    { day: "sat", ranges: [] },
    { day: "sun", ranges: [] },
];

export const MOCK_DEFAULT_APPOINTMENT: FacilityAppointmentDto = { mode: "appointment", leadHours: 24, lumper: false, driverAssist: false };

export const MOCK_FACILITY_SEEDS: Partial<
    Record<string, { facilityType: FacilityType; instructions: string | null; contacts: { name: string; role: string; phone: string; email: string }[]; appointment?: FacilityAppointmentDto }>
> = {
    chi: {
        facilityType: "pickup",
        instructions: "Check in at the north gate guard shack. Doors 12 to 18 are outbound. No overnight parking.",
        contacts: [{ name: "Luis Ortega", role: "Shipping lead", phone: "+1 773 555 0142", email: "shipping.chi@northline.example" }],
    },
    dal: { facilityType: "both", instructions: "Crossdock: drop trailers in the east yard, rows C to F.", contacts: [], appointment: { mode: "firstCome", leadHours: null, lumper: true, driverAssist: false } },
    lax: { facilityType: "delivery", instructions: "Reefer units must be running at check-in. Pulp temperatures are taken at the door.", contacts: [] },
};

export const MOCK_REGION_ZONES: Partial<Record<string, string>> = {
    WA: "America/Los_Angeles",
    OR: "America/Los_Angeles",
    CA: "America/Los_Angeles",
    NV: "America/Los_Angeles",
    ID: "America/Boise",
    AZ: "America/Phoenix",
    UT: "America/Denver",
    CO: "America/Denver",
    NM: "America/Denver",
    MT: "America/Denver",
    TX: "America/Chicago",
    OK: "America/Chicago",
    KS: "America/Chicago",
    NE: "America/Chicago",
    MO: "America/Chicago",
    IA: "America/Chicago",
    MN: "America/Chicago",
    WI: "America/Chicago",
    IL: "America/Chicago",
    AR: "America/Chicago",
    LA: "America/Chicago",
    MS: "America/Chicago",
    AL: "America/Chicago",
    TN: "America/Chicago",
    IN: "America/Indiana/Indianapolis",
    MI: "America/Detroit",
};

export const MOCK_GEOCODE = {
    outagePostalCode: "99999",
    easternZone: "America/New_York",
    messages: { invalid: "Check the facility details", unverifiable: "The address couldn't be verified; confirm a pin", missing: "Facility not found", stale: "A colleague changed this facility", used: "This facility is used by loads; archive it instead" },
} as const;

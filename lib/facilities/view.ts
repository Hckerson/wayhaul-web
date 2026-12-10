import { nanoid } from "nanoid";
import type { FacilityDto, FacilityInputDto, FacilityOptionDto } from "@/lib/contract/schemas";
import { FACILITIES_COPY, FACILITY_EDITOR_COPY } from "@/lib/data/facilities/copy";
import { FACILITY, FACILITY_DAYS } from "@/lib/facilities/constants";
import type { FacilityDay, FacilityForm, FormProblem } from "@/lib/types";
import { UI_LOCALE } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";
import { overlaps } from "@/lib/validations/facilities";

const { errors } = FACILITY_EDITOR_COPY;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const facilityFieldId = (field: string) => `facility-${field}`;

export const blankForm = (timeZone: string): FacilityForm => ({
    name: "",
    line1: "",
    city: "",
    region: "",
    postalCode: "",
    timeZone,
    facilityType: "both",
    latitude: "",
    longitude: "",
    pinned: false,
    hours: FACILITY_DAYS.map((day) => ({ day, ranges: [] })),
    mode: "appointment",
    leadHours: "24",
    lumper: false,
    driverAssist: false,
    instructions: "",
    contacts: [],
});

export const formOf = (facility: FacilityDto): FacilityForm => ({
    name: facility.name,
    line1: facility.line1,
    city: facility.city,
    region: facility.region,
    postalCode: facility.postalCode,
    timeZone: facility.timeZone,
    facilityType: facility.facilityType,
    latitude: String(facility.latitude),
    longitude: String(facility.longitude),
    pinned: true,
    hours: FACILITY_DAYS.map((day) => ({ day, ranges: (facility.hours.find((entry) => entry.day === day)?.ranges ?? []).map((range) => ({ ...range, key: nanoid(6) })) })),
    mode: facility.appointment.mode,
    leadHours: facility.appointment.leadHours === null ? "" : String(facility.appointment.leadHours),
    lumper: facility.appointment.lumper,
    driverAssist: facility.appointment.driverAssist,
    instructions: facility.instructions ?? "",
    contacts: facility.contacts.map(({ name, role, phone, email }) => ({ key: nanoid(6), name, role: role ?? "", phone: phone ?? "", email: email ?? "" })),
});

const orNull = (value: string) => value.trim() || null;

export const coordinatesOf = ({ latitude, longitude }: Pick<FacilityForm, "latitude" | "longitude">) => {
    const lat = Number(latitude);
    const lon = Number(longitude);
    const valid = latitude.trim() !== "" && longitude.trim() !== "" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    return valid ? { latitude: lat, longitude: lon } : null;
};

export const inputOf = (form: FacilityForm, manual: boolean): FacilityInputDto => ({
    name: form.name.trim(),
    line1: form.line1.trim(),
    city: form.city.trim(),
    region: form.region.trim().toUpperCase(),
    postalCode: form.postalCode.trim(),
    timeZone: form.timeZone,
    facilityType: form.facilityType,
    pin: manual ? coordinatesOf(form) : null,
    hours: form.hours.map(({ day, ranges }) => ({ day, ranges: ranges.map(({ opens, closes }) => ({ opens, closes })) })),
    appointment: { mode: form.mode, leadHours: form.mode === "appointment" && form.leadHours.trim() ? Number(form.leadHours) : null, lumper: form.lumper, driverAssist: form.driverAssist },
    instructions: orNull(form.instructions),
    contacts: form.contacts.map(({ name, role, phone, email }) => ({ name: name.trim(), role: orNull(role), phone: orNull(phone), email: orNull(email) })),
});

const dayProblem = (day: FacilityDay, ranges: FacilityForm["hours"][number]["ranges"]) => {
    const label = { day: FACILITIES_COPY.days[day] };
    if (ranges.some((range) => !FACILITY.time.test(range.opens) || !FACILITY.time.test(range.closes))) return fillTemplate(errors.time, label);
    if (ranges.some((range) => range.closes <= range.opens)) return fillTemplate(errors.range, label);
    return overlaps(ranges) ? fillTemplate(errors.overlap, label) : null;
};

export const facilityProblems = (form: FacilityForm, zones: readonly string[]): FormProblem<string>[] => {
    const required: [keyof FacilityForm, string, boolean][] = [
        ["name", errors.name, form.name.trim() === ""],
        ["line1", errors.line1, form.line1.trim() === ""],
        ["city", errors.city, form.city.trim() === ""],
        ["region", errors.region, form.region.trim().length < 2 || form.region.trim().length > FACILITY.region],
        ["postalCode", errors.postalCode, form.postalCode.trim() === ""],
        ["timeZone", errors.zone, !zones.includes(form.timeZone)],
        ["latitude", errors.coordinates, form.pinned && coordinatesOf(form) === null],
        ["leadHours", fillTemplate(errors.leadHours, { max: String(FACILITY.leadHours) }), form.mode === "appointment" && form.leadHours.trim() !== "" && !(/^\d+$/.test(form.leadHours.trim()) && Number(form.leadHours) <= FACILITY.leadHours)],
        ["instructions", fillTemplate(errors.instructions, { max: String(FACILITY.instructions) }), form.instructions.length > FACILITY.instructions],
    ];
    const days = form.hours.flatMap(({ day, ranges }) => {
        const message = dayProblem(day, ranges);
        return message ? [{ field: facilityFieldId(`hours-${day}`), message }] : [];
    });
    const contacts = form.contacts.flatMap((contact, index) => {
        const label = { index: String(index + 1) };
        if (!contact.name.trim()) return [{ field: facilityFieldId(`contact-${contact.key}-name`), message: fillTemplate(errors.contactName, label) }];
        return contact.email.trim() && !EMAIL.test(contact.email.trim()) ? [{ field: facilityFieldId(`contact-${contact.key}-email`), message: fillTemplate(errors.contactEmail, label) }] : [];
    });
    return [...required.flatMap(([field, message, broken]) => (broken ? [{ field: facilityFieldId(field), message }] : [])), ...days, ...contacts];
};

const DAYS_PER_WEEK = 7;

const dayIndex = (now: number, timeZone: string) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat(UI_LOCALE, { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now).map((part) => [part.type, part.value]));
    const sunday = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))).getUTCDay();
    return (sunday + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
};

export const todayText = ({ hours, timeZone }: Pick<FacilityDto, "hours" | "timeZone">, now: number) => {
    const day = FACILITY_DAYS[dayIndex(now, timeZone)];
    const ranges = hours.find((entry) => entry.day === day)?.ranges ?? [];
    return ranges.length > 0 ? ranges.map((range) => `${range.opens}–${range.closes}`).join(", ") : FACILITIES_COPY.closedToday;
};

export const usZones = () => Intl.supportedValuesOf("timeZone").filter((zone) => zone.startsWith(FACILITY.zonePrefix));

export const optionLabel = (facility: Pick<FacilityOptionDto, "line1" | "city" | "region" | "postalCode">) => `${facility.line1}, ${facility.city}, ${facility.region} ${facility.postalCode}`;


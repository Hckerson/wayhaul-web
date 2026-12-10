import { z } from "zod";
import {
    facilityAppointmentDtoSchema,
    facilityContactInputDtoSchema,
    facilityDtoSchema,
    facilityHoursDtoSchema,
    facilityInputDtoSchema,
    facilityPinDtoSchema,
    facilityRangeDtoSchema,
    facilityRemovedDtoSchema,
    facilityUpdateDtoSchema,
    geocodeResultDtoSchema,
} from "@/lib/contract/schemas";
import { FACILITY, FACILITY_DAYS, FACILITY_TYPES } from "@/lib/facilities/constants";
import { enveloped } from "@/lib/validations/freight";

const text = (max: number) => z.string().trim().min(1).max(max);
const time = z.string().regex(FACILITY.time);

const range = facilityRangeDtoSchema.extend({ opens: time, closes: time }).refine(({ opens, closes }) => closes > opens);

export const overlaps = (ranges: readonly { opens: string; closes: string }[]) =>
    [...ranges].sort((first, second) => first.opens.localeCompare(second.opens)).some((current, index, sorted) => index > 0 && current.opens < sorted[index - 1].closes);

const hours = z
    .array(facilityHoursDtoSchema.extend({ day: z.enum(FACILITY_DAYS), ranges: z.array(range).max(FACILITY.rangesPerDay) }))
    .length(FACILITY_DAYS.length)
    .refine((days) => new Set(days.map((day) => day.day)).size === FACILITY_DAYS.length && days.every((day) => !overlaps(day.ranges)));

const fields = {
    name: text(FACILITY.name),
    line1: text(FACILITY.line1),
    city: text(FACILITY.city),
    region: text(FACILITY.region),
    postalCode: text(FACILITY.postalCode),
    timeZone: text(FACILITY.contactField),
    facilityType: z.enum(FACILITY_TYPES),
    pin: facilityPinDtoSchema.extend({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).nullable(),
    hours,
    appointment: facilityAppointmentDtoSchema.extend({ leadHours: z.number().int().min(0).max(FACILITY.leadHours).nullable() }),
    instructions: z.string().trim().max(FACILITY.instructions).nullable(),
    contacts: z
        .array(
            facilityContactInputDtoSchema.extend({
                name: text(FACILITY.contactField),
                role: z.string().trim().max(FACILITY.contactField).nullable(),
                phone: z.string().trim().max(FACILITY.phone).nullable(),
                email: z.email().nullable(),
            }),
        )
        .max(FACILITY.contacts),
};

export const facilityInputSchema = facilityInputDtoSchema.extend(fields);

export const facilityUpdateSchema = facilityUpdateDtoSchema.extend({ ...fields, version: z.number().int().positive() });

export const facilityVersionSchema = z.object({ version: z.number().int().positive() });

export const facilityArchiveSchema = facilityVersionSchema.extend({ archived: z.boolean() });

export const facilityListQuerySchema = z.object({
    type: z.enum(FACILITY_TYPES).optional(),
    city: z.string().trim().max(FACILITY.city).optional(),
    archived: z.enum(["true", "false"]).optional(),
});

export const geocodeQuerySchema = z.object({ line1: text(FACILITY.line1), city: text(FACILITY.city), region: text(FACILITY.region), postalCode: z.string().trim().max(FACILITY.postalCode).optional() });

export const facilityFiltersSchema = z.object({ type: z.enum(FACILITY_TYPES).nullable(), city: z.string().nullable(), archived: z.boolean() });

export const facilityParamSchema = z.object({ type: z.enum(FACILITY_TYPES), city: z.string().trim().min(1).max(FACILITY.city), archived: z.literal("true") });

export const facilityFormSchema = z.object({
    name: z.string(),
    line1: z.string(),
    city: z.string(),
    region: z.string(),
    postalCode: z.string(),
    timeZone: z.string(),
    facilityType: z.enum(FACILITY_TYPES),
    latitude: z.string(),
    longitude: z.string(),
    pinned: z.boolean(),
    hours: z.array(z.object({ day: z.enum(FACILITY_DAYS), ranges: z.array(z.object({ key: z.string(), opens: z.string(), closes: z.string() })) })),
    mode: facilityAppointmentDtoSchema.shape.mode,
    leadHours: z.string(),
    lumper: z.boolean(),
    driverAssist: z.boolean(),
    instructions: z.string(),
    contacts: z.array(z.object({ key: z.string(), name: z.string(), role: z.string(), phone: z.string(), email: z.string() })),
});

export const facilityEnvelopeSchema = enveloped(facilityDtoSchema);

export const facilityRemovedEnvelopeSchema = enveloped(facilityRemovedDtoSchema);

export const geocodeEnvelopeSchema = enveloped(geocodeResultDtoSchema);

import { z } from "zod";
import { CARRIER_LOAD_STAGES } from "@/lib/carrier/loads";
import { LOAD_SEARCH_MAX } from "@/lib/loads/constants";
import { LOAD_DATE_FIELDS, LOAD_FILTER_LIMITS, LOAD_SORTS } from "@/lib/loads/shipments";

const party = z.string().trim().min(1).max(LOAD_FILTER_LIMITS.party);

export const carrierLoadParamSchema = z.object({
    status: z.string().trim().min(1),
    needsAssignment: z.literal("true"),
    q: z.string().trim().max(LOAD_SEARCH_MAX),
    exceptions: z.literal("true"),
    from: z.iso.date(),
    to: z.iso.date(),
    dateField: z.enum(LOAD_DATE_FIELDS),
    shipper: party,
    driver: party,
    sort: z.enum(LOAD_SORTS),
});

export const carrierLoadFiltersSchema = z.object({
    stage: z.enum(CARRIER_LOAD_STAGES),
    q: z.string(),
    exceptions: z.boolean(),
    from: z.iso.date().nullable(),
    to: z.iso.date().nullable(),
    dateField: z.enum(LOAD_DATE_FIELDS),
    shipper: z.string().nullable(),
    driver: z.string().nullable(),
    sort: z.enum(LOAD_SORTS).nullable(),
});

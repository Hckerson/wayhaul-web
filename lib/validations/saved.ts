import { z } from "zod";
import {
    createSavedSearchDtoSchema,
    deleteSavedSearchDtoSchema,
    savedSearchDeletedDtoSchema,
    savedSearchDtoSchema,
    savedSearchListDtoSchema,
    updateSavedSearchDtoSchema,
    watchedLoadListDtoSchema,
} from "@/lib/contract/schemas";
import { SAVED } from "@/lib/saved/constants";
import { enveloped } from "@/lib/validations/freight";

const name = z.string().trim().min(1).max(SAVED.nameMax);
const query = z.string().max(SAVED.queryMax);
const moment = z.string().refine((value) => !Number.isNaN(Date.parse(value)));

export const savedSearchCreateSchema = createSavedSearchDtoSchema.extend({ name, query, idempotencyKey: z.string().min(8).max(64) });

export const savedSearchUpdateSchema = updateSavedSearchDtoSchema.extend({ name: name.optional(), query: query.optional(), pausedUntil: moment.nullable().optional() });

export const savedSearchDeleteSchema = deleteSavedSearchDtoSchema;

export const savedSearchListEnvelopeSchema = enveloped(savedSearchListDtoSchema);
export const savedSearchEnvelopeSchema = enveloped(savedSearchDtoSchema);
export const savedSearchDeletedEnvelopeSchema = enveloped(savedSearchDeletedDtoSchema);
export const watchedLoadsEnvelopeSchema = enveloped(watchedLoadListDtoSchema);

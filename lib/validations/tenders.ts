import { z } from "zod";
import {
    carrierMatchDtoSchema,
    preferredCarrierAddDtoSchema,
    preferredCarrierDtoSchema,
    preferredCarrierRemovedDtoSchema,
    tenderDeclineDtoSchema,
    tenderProgressDtoSchema,
    tenderRuleCreateDtoSchema,
    tenderRuleDeletedDtoSchema,
    tenderRuleDtoSchema,
    tenderRuleUpdateDtoSchema,
    tenderRuleVersionDtoSchema,
} from "@/lib/contract/schemas";
import { TENDER, TENDER_FALLBACKS } from "@/lib/tenders/constants";
import { enveloped } from "@/lib/validations/freight";

const id = z.string().trim().min(1).max(64);
const place = z.object({ city: z.string().trim().min(1).max(120), region: z.string().trim().min(1).max(64) });

const carrierIds = z
    .array(id)
    .min(1, "empty")
    .refine((ids) => new Set(ids).size === ids.length, "duplicate");

const windowMinutes = z.number().int("window").min(TENDER.window.min, "window").max(TENDER.window.max, "window");

export const tenderRuleCreateSchema = tenderRuleCreateDtoSchema.extend({ origin: place, destination: place, carrierIds, windowMinutes, fallback: z.enum(TENDER_FALLBACKS) });

export const tenderRuleUpdateSchema = tenderRuleUpdateDtoSchema.extend({ version: z.number().int().positive(), carrierIds, windowMinutes, fallback: z.enum(TENDER_FALLBACKS) });

export const tenderRuleVersionSchema = tenderRuleVersionDtoSchema.extend({ version: z.number().int().positive() });

export const preferredAddSchema = preferredCarrierAddDtoSchema.extend({ carrierId: id });

export const tenderDeclineSchema = tenderDeclineDtoSchema.extend({ reason: z.string().trim().max(TENDER.reasonMax).nullable() });

export const carrierSearchSchema = z.object({ q: z.string().trim().min(TENDER.searchMin).max(64) });

export const preferredListEnvelopeSchema = enveloped(z.array(preferredCarrierDtoSchema));

export const preferredEnvelopeSchema = enveloped(preferredCarrierDtoSchema);

export const preferredRemovedEnvelopeSchema = enveloped(preferredCarrierRemovedDtoSchema);

export const carrierMatchesEnvelopeSchema = enveloped(z.array(carrierMatchDtoSchema));

export const tenderRulesEnvelopeSchema = enveloped(z.array(tenderRuleDtoSchema));

export const tenderRuleEnvelopeSchema = enveloped(tenderRuleDtoSchema);

export const tenderRuleDeletedEnvelopeSchema = enveloped(tenderRuleDeletedDtoSchema);

export const tenderProgressEnvelopeSchema = enveloped(tenderProgressDtoSchema);

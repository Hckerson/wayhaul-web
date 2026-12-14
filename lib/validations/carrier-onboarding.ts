import { z } from "zod";
import {
    agreementSignInputDtoSchema,
    authorityRecordDtoSchema,
    carrierAuthorityInputDtoSchema,
    carrierCompanyInputDtoSchema,
    carrierOnboardingDtoSchema,
    complianceStatusDtoSchema,
    onboardingVersionDtoSchema,
    payoutInputDtoSchema,
} from "@/lib/contract/schemas";
import { CARRIER_ONBOARDING } from "@/lib/carrier-onboarding/constants";
import { enveloped } from "@/lib/validations/freight";
import { onboardingContactSchema } from "@/lib/validations/onboarding";

const text = (max: number) => z.string().trim().min(1).max(max);
const usdot = z.string().trim().regex(CARRIER_ONBOARDING.usdotPattern);
const mc = z.string().trim().regex(CARRIER_ONBOARDING.mcPattern);

export const authorityQuerySchema = z.object({ usdot, mc });

export const authorityInputSchema = carrierAuthorityInputDtoSchema.extend({ usdot, mc, legalName: text(160).nullable() }).refine(({ manual, legalName }) => !manual || legalName !== null);

export const carrierCompanyInputSchema = carrierCompanyInputDtoSchema.extend({
    contacts: z.array(onboardingContactSchema).min(1).max(4),
    fleetSize: z.number().int().min(1).max(CARRIER_ONBOARDING.maxFleet),
    equipment: carrierCompanyInputDtoSchema.shape.equipment.min(1),
    lanes: z.array(text(80)).max(CARRIER_ONBOARDING.maxLanes),
    regions: carrierCompanyInputDtoSchema.shape.regions.min(1),
});

export const agreementSignSchema = agreementSignInputDtoSchema.extend({ attested: z.literal(true), signerName: text(200) });
export const versionInputSchema = onboardingVersionDtoSchema;
export const payoutInputSchema = payoutInputDtoSchema.extend({ methodId: text(120) });
export const carrierQuerySchema = z.object({ org: z.string().trim().min(1).max(64).optional() });

export const carrierOnboardingEnvelopeSchema = enveloped(carrierOnboardingDtoSchema);
export const authorityEnvelopeSchema = enveloped(authorityRecordDtoSchema);
export const complianceEnvelopeSchema = enveloped(complianceStatusDtoSchema);

export const sameSigner = (typed: string, account: string) => {
    const normal = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
    return normal(typed) === normal(account);
};

import { z } from "zod";
import {
    addClaimEvidenceDtoSchema,
    claimDtoSchema,
    claimEligibilityDtoSchema,
    claimListDtoSchema,
    createClaimDtoSchema,
    decideClaimDtoSchema,
    resolveClaimDtoSchema,
    respondToClaimDtoSchema,
} from "@/lib/contract/schemas";
import { CLAIM_TURNS, CLAIMS } from "@/lib/claims/constants";
import { enveloped } from "@/lib/validations/freight";

const key = z.string().min(8).max(64);
const note = z.string().trim().min(CLAIMS.noteMin).max(CLAIMS.noteMax);

export const claimListQuerySchema = z.object({
    status: claimDtoSchema.shape.status.optional(),
    type: claimDtoSchema.shape.type.optional(),
    turn: z.enum(CLAIM_TURNS).optional(),
    load: z.string().trim().min(1).max(32).optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const createClaimSchema = createClaimDtoSchema.extend({
    amountCents: z.number().int().min(1),
    description: z.string().trim().min(CLAIMS.descriptionMin).max(CLAIMS.descriptionMax),
    idempotencyKey: key,
});

export const respondToClaimSchema = respondToClaimDtoSchema.extend({ body: note, idempotencyKey: key });

export const addClaimEvidenceSchema = addClaimEvidenceDtoSchema.extend({ documentIds: z.array(z.string().min(1)).min(1) });

export const resolveClaimSchema = resolveClaimDtoSchema
    .extend({ reason: z.string().trim().min(CLAIMS.noteMin).max(CLAIMS.reasonMax).optional(), idempotencyKey: key })
    .refine(({ decision, reason }) => decision === "accept" || reason !== undefined, { path: ["reason"] });

export const decideClaimSchema = decideClaimDtoSchema
    .extend({ amountCents: z.number().int().min(1).optional(), note: z.string().trim().min(CLAIMS.noteMin).max(CLAIMS.reasonMax), idempotencyKey: key })
    .refine(({ outcome, amountCents }) => outcome === "deny" || amountCents !== undefined, { path: ["amountCents"] });

export const claimDraftSchema = z.object({
    key: z.string(),
    savedAt: z.string(),
    loadId: z.string(),
    subjectId: z.string().nullable(),
    type: claimDtoSchema.shape.type.nullable(),
    amount: z.string(),
    description: z.string(),
    documentIds: z.array(z.string()),
});

export const claimListEnvelopeSchema = enveloped(claimListDtoSchema);
export const claimEnvelopeSchema = enveloped(claimDtoSchema);
export const claimEligibilityEnvelopeSchema = enveloped(claimEligibilityDtoSchema);

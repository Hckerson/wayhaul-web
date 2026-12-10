import { z } from "zod";
import { acceptAmendmentDtoSchema, amendmentDtoSchema, declineAmendmentDtoSchema, withdrawAmendmentDtoSchema } from "@/lib/contract/schemas";
import { LOAD_BOARD } from "@/lib/load-board/constants";
import { LOAD_REASON_MAX } from "@/lib/loads/constants";
import { enveloped } from "@/lib/validations/freight";

const KEY_MAX = 64;

export const acceptAmendmentSchema = acceptAmendmentDtoSchema.extend({
    signerName: z.string().trim().min(1).max(LOAD_BOARD.signerMax),
    attested: z.literal(true),
    idempotencyKey: z.string().min(1).max(KEY_MAX),
});

export const declineAmendmentSchema = declineAmendmentDtoSchema.extend({
    reason: z.string().trim().min(1).max(LOAD_REASON_MAX),
    idempotencyKey: z.string().min(1).max(KEY_MAX),
});

export const withdrawAmendmentSchema = withdrawAmendmentDtoSchema.extend({ reason: z.string().trim().min(1).max(LOAD_REASON_MAX) });

export const amendmentEnvelopeSchema = enveloped(amendmentDtoSchema);
export const amendmentsEnvelopeSchema = enveloped(z.array(amendmentDtoSchema));

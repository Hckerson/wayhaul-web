import { z } from "zod";
import { actOnExceptionDtoSchema, exceptionDtoSchema, exceptionItemDtoSchema, handOffExceptionDtoSchema, resolveExceptionDtoSchema } from "@/lib/contract/schemas";
import { LOAD_REASON_MAX } from "@/lib/loads/constants";
import { EXCEPTION_AGES, EXCEPTION_OWNERS, EXCEPTION_QUEUE } from "@/lib/ops/constants";
import { enveloped } from "@/lib/validations/freight";

const KEY_MAX = 64;
const note = z.string().trim().max(LOAD_REASON_MAX).optional();
const key = z.string().min(1).max(KEY_MAX);

export const exceptionQuerySchema = z.object({
    type: exceptionItemDtoSchema.shape.type.optional(),
    severity: exceptionItemDtoSchema.shape.severity.optional(),
    owner: z.enum(EXCEPTION_OWNERS).optional(),
    age: z.enum(EXCEPTION_AGES).optional(),
    limit: z.coerce.number().int().min(1).max(EXCEPTION_QUEUE.pageMax).optional(),
});

export const handOffExceptionSchema = handOffExceptionDtoSchema.extend({ agentId: z.string().min(1), note: z.string().trim().min(1).max(EXCEPTION_QUEUE.noteMax) });

export const actOnExceptionSchema = actOnExceptionDtoSchema.extend({ note, idempotencyKey: key });

export const resolveExceptionSchema = resolveExceptionDtoSchema.extend({ note, idempotencyKey: key });

export const exceptionEnvelopeSchema = enveloped(exceptionDtoSchema);
export const exceptionQueueEnvelopeSchema = enveloped(z.array(exceptionItemDtoSchema));

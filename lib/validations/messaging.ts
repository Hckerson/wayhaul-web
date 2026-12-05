import { z } from "zod";
import {
    attachmentRequestDtoSchema,
    attachmentUploadDtoSchema,
    markThreadReadDtoSchema,
    messageAttachmentDtoSchema,
    messageDtoSchema,
    messagePageDtoSchema,
    sendMessageDtoSchema,
    threadDtoSchema,
    threadPageDtoSchema,
} from "@/lib/contract/schemas";
import { DOCUMENT_RULES } from "@/lib/loads/constants";
import { MESSAGE_MAX_LENGTH, MESSAGING, THREAD_KINDS } from "@/lib/messaging/constants";
import { enveloped } from "@/lib/validations/freight";

const ID_MAX = 64;
const REFERENCE_MAX = 24;

export const threadQuerySchema = z.object({
    unread: z.enum(["true", "false"]).optional(),
    kind: z.enum(THREAD_KINDS).optional(),
    q: z.string().trim().min(1).max(REFERENCE_MAX).optional(),
    cursor: z.string().regex(/^\d+$/).optional(),
    limit: z.coerce.number().int().min(1).max(MESSAGING.maxPage).optional(),
});

export const messageQuerySchema = z.object({
    before: z.string().min(1).max(ID_MAX).optional(),
    limit: z.coerce.number().int().min(1).max(MESSAGING.maxPage).optional(),
});

export const sendMessageSchema = sendMessageDtoSchema
    .extend({
        clientId: z.string().min(1).max(ID_MAX),
        body: z.string().trim().max(MESSAGE_MAX_LENGTH),
        attachmentIds: z.array(z.string().min(1).max(ID_MAX)).max(MESSAGING.attachmentsMax),
    })
    .refine(({ body, attachmentIds }) => body.length > 0 || attachmentIds.length > 0, { path: ["body"] });

export const markReadSchema = markThreadReadDtoSchema.extend({ messageId: z.string().min(1).max(ID_MAX) });

export const attachmentRequestSchema = attachmentRequestDtoSchema.extend({
    fileName: z.string().trim().min(1).max(DOCUMENT_RULES.nameMax),
    sizeBytes: z.number().int().min(1).max(DOCUMENT_RULES.maxBytes),
});

export const storedDraftsSchema = z.record(
    z.string(),
    z.object({
        text: z.string(),
        unsent: z.array(
            z.object({
                clientId: z.string(),
                body: z.string(),
                attachments: z.array(messageAttachmentDtoSchema),
                state: z.enum(["sending", "failed"]),
                reason: z.string().nullable(),
            }),
        ),
    }),
);

export const threadEnvelopeSchema = enveloped(threadDtoSchema);
export const threadPageEnvelopeSchema = enveloped(threadPageDtoSchema);
export const messagePageEnvelopeSchema = enveloped(messagePageDtoSchema);
export const messageEnvelopeSchema = enveloped(messageDtoSchema);
export const attachmentEnvelopeSchema = enveloped(messageAttachmentDtoSchema);
export const attachmentUploadEnvelopeSchema = enveloped(attachmentUploadDtoSchema);

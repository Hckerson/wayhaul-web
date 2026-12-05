"use server";
import { routes } from "@/lib/contract/routes";
import type { AttachmentRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { attachmentRequestSchema, attachmentUploadEnvelopeSchema } from "@/lib/validations/messaging";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const requestThreadAttachment = withSessionAction(async (_context, threadId: string, input: AttachmentRequestDto) => {
    const parsed = attachmentRequestSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.messagingRequestAttachment(pathSegment(threadId)), parsed.data, attachmentUploadEnvelopeSchema) : invalidInput();
});

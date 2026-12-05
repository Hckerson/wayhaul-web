"use server";
import { routes } from "@/lib/contract/routes";
import { attachmentEnvelopeSchema } from "@/lib/validations/messaging";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const completeThreadAttachment = withSessionAction(async (_context, attachmentId: string) => {
    return backendMutation(routes.messagingCompleteAttachment(pathSegment(attachmentId)), {}, attachmentEnvelopeSchema);
});

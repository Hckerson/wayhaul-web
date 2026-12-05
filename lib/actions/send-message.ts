"use server";
import { routes } from "@/lib/contract/routes";
import type { SendMessageDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { messageEnvelopeSchema, sendMessageSchema } from "@/lib/validations/messaging";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const sendMessage = withSessionAction(async (_context, threadId: string, input: SendMessageDto) => {
    const parsed = sendMessageSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.messagingSend(pathSegment(threadId)), parsed.data, messageEnvelopeSchema) : invalidInput();
});

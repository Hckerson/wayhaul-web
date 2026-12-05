"use server";
import { routes } from "@/lib/contract/routes";
import type { MarkThreadReadDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { markReadSchema, threadEnvelopeSchema } from "@/lib/validations/messaging";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const markThreadRead = withSessionAction(async (_context, threadId: string, input: MarkThreadReadDto) => {
    const parsed = markReadSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.messagingMarkRead(pathSegment(threadId)), parsed.data, threadEnvelopeSchema) : invalidInput();
});

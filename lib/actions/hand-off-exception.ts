"use server";
import { routes } from "@/lib/contract/routes";
import type { HandOffExceptionDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { exceptionEnvelopeSchema, handOffExceptionSchema } from "@/lib/validations/exceptions";

export const handOffException = withSessionAction(async (_context, exceptionId: string, input: HandOffExceptionDto) => {
    const parsed = handOffExceptionSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.exceptionsHandOff(pathSegment(exceptionId)), parsed.data, exceptionEnvelopeSchema) : invalidInput();
});

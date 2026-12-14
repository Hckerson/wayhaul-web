"use server";
import { routes } from "@/lib/contract/routes";
import type { ActOnExceptionDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { exceptionEnvelopeSchema, actOnExceptionSchema } from "@/lib/validations/exceptions";

export const actOnException = withSessionAction(async (_context, exceptionId: string, input: ActOnExceptionDto) => {
    const parsed = actOnExceptionSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.exceptionsAct(pathSegment(exceptionId)), parsed.data, exceptionEnvelopeSchema) : invalidInput();
});

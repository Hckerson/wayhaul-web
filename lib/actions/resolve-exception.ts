"use server";
import { routes } from "@/lib/contract/routes";
import type { ResolveExceptionDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { exceptionEnvelopeSchema, resolveExceptionSchema } from "@/lib/validations/exceptions";

export const resolveException = withSessionAction(async (_context, exceptionId: string, input: ResolveExceptionDto) => {
    const parsed = resolveExceptionSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.exceptionsResolve(pathSegment(exceptionId)), parsed.data, exceptionEnvelopeSchema) : invalidInput();
});

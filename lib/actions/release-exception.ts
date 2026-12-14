"use server";
import { routes } from "@/lib/contract/routes";
import type { ExceptionVersionDto } from "@/lib/contract/schemas";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { exceptionEnvelopeSchema } from "@/lib/validations/exceptions";

export const releaseException = withSessionAction(async (_context, exceptionId: string, input: ExceptionVersionDto) => {
    return backendMutation(routes.exceptionsRelease(pathSegment(exceptionId)), { version: input.version }, exceptionEnvelopeSchema);
});

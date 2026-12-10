"use server";
import { routes } from "@/lib/contract/routes";
import type { AcceptAmendmentDto } from "@/lib/contract/schemas";
import { acceptAmendmentSchema, amendmentEnvelopeSchema } from "@/lib/validations/amendments";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const acceptAmendment = withSessionAction(async (_context, loadId: string, amendmentId: string, input: AcceptAmendmentDto) => {
    const parsed = acceptAmendmentSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.loadsAcceptAmendment(pathSegment(loadId), pathSegment(amendmentId)), parsed.data, amendmentEnvelopeSchema) : invalidInput();
});

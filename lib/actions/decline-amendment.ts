"use server";
import { routes } from "@/lib/contract/routes";
import type { DeclineAmendmentDto } from "@/lib/contract/schemas";
import { amendmentEnvelopeSchema, declineAmendmentSchema } from "@/lib/validations/amendments";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const declineAmendment = withSessionAction(async (_context, loadId: string, amendmentId: string, input: DeclineAmendmentDto) => {
    const parsed = declineAmendmentSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.loadsDeclineAmendment(pathSegment(loadId), pathSegment(amendmentId)), parsed.data, amendmentEnvelopeSchema) : invalidInput();
});

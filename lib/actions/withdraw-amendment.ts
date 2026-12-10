"use server";
import { routes } from "@/lib/contract/routes";
import type { WithdrawAmendmentDto } from "@/lib/contract/schemas";
import { amendmentEnvelopeSchema, withdrawAmendmentSchema } from "@/lib/validations/amendments";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const withdrawAmendment = withSessionAction(async (_context, loadId: string, amendmentId: string, input: WithdrawAmendmentDto) => {
    const parsed = withdrawAmendmentSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.loadsWithdrawAmendment(pathSegment(loadId), pathSegment(amendmentId)), parsed.data, amendmentEnvelopeSchema) : invalidInput();
});

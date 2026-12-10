"use server";
import { routes } from "@/lib/contract/routes";
import type { DecideApprovalDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { approvalDecisionEnvelopeSchema, decideApprovalSchema } from "@/lib/validations/approvals";

export const decideApproval = withSessionAction(async (_context, requestId: string, input: DecideApprovalDto) => {
    const parsed = decideApprovalSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.approvalsDecide(pathSegment(requestId)), parsed.data, approvalDecisionEnvelopeSchema) : invalidInput();
});

"use server";
import { routes } from "@/lib/contract/routes";
import type { CreateApprovalDelegationDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { delegationEnvelopeSchema, delegationSchema } from "@/lib/validations/approvals";

export const delegateApprovals = withSessionAction(async (_context, input: CreateApprovalDelegationDto) => {
    const parsed = delegationSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.approvalsDelegate(), parsed.data, delegationEnvelopeSchema) : invalidInput();
});

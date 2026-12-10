"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { delegationEndedEnvelopeSchema } from "@/lib/validations/approvals";

export const endDelegation = withSessionAction(async (_context, delegationId: string) =>
    backendMutation(routes.approvalsEndDelegation(pathSegment(delegationId)), {}, delegationEndedEnvelopeSchema),
);

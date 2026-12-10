import { routes } from "@/lib/contract/routes";
import { createDelegation, endDelegation, listDelegations } from "@/lib/mocks/approval-delegations";
import { approvalLane, decideApproval, listApprovals, viewApproval } from "@/lib/mocks/approvals";
import { pathOf } from "@/lib/mocks/match-route";
import type { MockHandler } from "@/lib/types";

export const APPROVAL_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.approvalsList())}`]: listApprovals,
    [`GET ${routes.approvalsDelegations()}`]: listDelegations,
    [`POST ${routes.approvalsDelegate()}`]: createDelegation,
    [`POST ${routes.approvalsEndDelegation(":delegationId")}`]: endDelegation,
    [`GET ${routes.approvalsFindOne(":requestId")}`]: viewApproval,
    [`GET ${routes.approvalsLane(":requestId")}`]: approvalLane,
    [`POST ${routes.approvalsDecide(":requestId")}`]: decideApproval,
};

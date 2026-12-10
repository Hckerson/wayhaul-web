import type { ApprovalDecisionDto, ApprovalDecisionResultDto, ApprovalRequestDto, PostLoadRequestDto } from "@/lib/contract/schemas";
import type { z } from "zod";
import type { APPROVAL_VIEWS } from "@/lib/approvals/constants";
import type { approvalListQuerySchema } from "@/lib/validations/approvals";

export type ApprovalType = ApprovalRequestDto["type"];

export type ApprovalStatus = ApprovalRequestDto["status"];

export type ApprovalDecision = ApprovalDecisionDto["decision"];

export type ApprovalOutcome = ApprovalDecisionResultDto["outcome"];

export type ApprovalView = (typeof APPROVAL_VIEWS)[number];

export type ApprovalQuery = z.infer<typeof approvalListQuerySchema>;

export interface MockApproval {
    id: string;
    type: ApprovalType;
    status: ApprovalStatus;
    organisation: string;
    loadId: string;
    bidId: string | null;
    amendmentId: string | null;
    requester: string;
    amountCents: number;
    limitCents: number;
    deadline: string;
    note: string | null;
    strategy: PostLoadRequestDto["strategy"] | null;
    version: number;
    createdAt: string;
    decision: ApprovalDecisionDto | null;
    keys: string[];
}

export type RaiseApproval = Pick<MockApproval, "type" | "organisation" | "loadId" | "requester" | "amountCents" | "limitCents" | "deadline"> &
    Partial<Pick<MockApproval, "bidId" | "amendmentId" | "note" | "strategy">>;

export interface MockApprovalSpec extends Omit<RaiseApproval, "deadline" | "amountCents"> {
    id: string;
    amountCents?: number;
    deadlineHours: number;
    ageHours: number;
    status?: ApprovalStatus;
    decided?: Omit<ApprovalDecisionDto, "at"> & { hoursAgo: number };
}

export interface MockDelegation {
    id: string;
    organisation: string;
    delegator: string;
    delegate: string;
    from: string;
    to: string;
    endedAt: string | null;
    keys: string[];
}

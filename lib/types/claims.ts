import type { z } from "zod";
import type { ClaimDecisionDto, ClaimDto, ClaimEvidenceDto, ClaimHistoryDto, ClaimProposalDto, ClaimResponseDto, ClaimSubjectDto, ClaimTurnDto } from "@/lib/contract/schemas";
import type { CLAIM_REASON_CODES } from "@/lib/claims/constants";
import type { claimDraftSchema, claimListQuerySchema } from "@/lib/validations/claims";
import type { LoadStatus } from "@/lib/types/enums";

export type ClaimDocumentType = ClaimEvidenceDto["type"];

export type ClaimRole = ClaimTurnDto["party"];

export type ClaimReasonCode = (typeof CLAIM_REASON_CODES)[number];

export type ClaimQuery = z.infer<typeof claimListQuerySchema>;

export type ClaimDraft = z.infer<typeof claimDraftSchema>;

export interface MockClaim {
    id: string;
    type: ClaimDto["type"];
    status: ClaimDto["status"];
    loadId: string;
    claimant: string;
    respondent: string;
    amountCents: number;
    description: string;
    subject: ClaimSubjectDto | null;
    evidence: { documentId: string; addedBy: string; addedAt: string }[];
    responses: ClaimResponseDto[];
    turn: { party: ClaimRole; deadline: string } | null;
    proposal: Omit<ClaimProposalDto, "effects"> | null;
    decision: Omit<ClaimDecisionDto, "effects"> | null;
    history: ClaimHistoryDto[];
    filedBy: string;
    filedAt: string;
    version: number;
    keys: string[];
    restoreStatus: LoadStatus | null;
}

interface SeedEvidence {
    type: ClaimDocumentType;
    fileName: string;
    by: string;
    hoursAgo: number;
}

interface SeedResponse {
    role: ClaimRole;
    author: string;
    body: string;
    hoursAgo: number;
}

export interface MockClaimSpec {
    id: string;
    type: ClaimDto["type"];
    loadId: string;
    claimant: string;
    amountCents: number;
    description: string;
    filedBy: string;
    hoursAgo: number;
    subject?: ClaimSubjectDto;
    evidence: readonly SeedEvidence[];
    responses: readonly SeedResponse[];
    history: readonly { status: ClaimDto["status"]; by: string; hoursAgo: number }[];
    turn?: { party: ClaimRole; inHours: number };
    proposal?: Omit<ClaimProposalDto, "effects" | "at"> & { hoursAgo: number };
    decision?: Omit<ClaimDecisionDto, "effects" | "at"> & { hoursAgo: number };
    restoreStatus?: LoadStatus;
}

export type ClaimFilterKey = "status" | "type" | "turn" | "load";

export type ClaimFilters = { [Key in ClaimFilterKey]: NonNullable<ClaimQuery[Key]> | null };

export type ClaimField = "subject" | "type" | "amount" | "description" | "evidence";

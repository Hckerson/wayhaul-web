import { TIME_MS } from "@/lib/constants";
import type { ClaimDocumentType, ClaimStatus, ClaimType, RoleKey } from "@/lib/types";

export const CLAIMS = {
    pageSize: 50,
    refreshMs: 60 * TIME_MS.second,
    windowMonths: 9,
    responseDays: 7,
    reviewDays: 10,
    descriptionMin: 20,
    descriptionMax: 2000,
    noteMin: 10,
    noteMax: 2000,
    reasonMax: 1000,
    draftKey: "haulr.claim-draft",
    draftMaxAgeDays: 30,
    referencePrefix: "CLM-",
    referenceLength: 6,
    dayFormat: "MMM d, yyyy",
    timeFormat: "h:mm a",
} as const;

export const CLAIM_FILER_ROLES = ["shipper.member", "shipper.admin", "shipper.finance", "shipper.approver", "carrier.admin", "carrier.dispatcher"] as const satisfies readonly RoleKey[];

export const CLAIM_ACT_ROLES = [...CLAIM_FILER_ROLES, "internal.finance"] as const satisfies readonly RoleKey[];

export const CLAIM_READ_ROLES = [...CLAIM_ACT_ROLES, "internal.support"] as const satisfies readonly RoleKey[];

export const CLAIM_FINANCE_ROLES = ["internal.finance"] as const satisfies readonly RoleKey[];

export const CLAIM_OPEN_STATUSES: readonly ClaimStatus[] = ["Filed", "UnderReview", "AwaitingResponse"];

export const CLAIM_EVIDENCE: Record<ClaimType, readonly ClaimDocumentType[]> = {
    overage: ["bol", "pod"],
    shortage: ["bol", "pod"],
    damage: ["damagePhoto", "pod"],
    billing: ["rateConfirmation"],
};

export const CLAIM_REASON_CODES = ["supported", "partial", "notLiable", "insufficientEvidence", "duplicate"] as const;

export const CLAIM_TURNS = ["mine", "theirs"] as const;

export const CLAIM_NEXT = ["none", "claimant", "respondent"] as const;

export const isOpenClaim = (status: ClaimStatus) => CLAIM_OPEN_STATUSES.includes(status);

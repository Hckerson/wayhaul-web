import type { AuditQuery, LoadStatus, RoleKey, VettingDecision, VettingReason, VettingRequestedKey, VettingStatus } from "@/lib/types";

export const COMPLIANCE_ROLES = ["internal.compliance"] as const satisfies readonly RoleKey[];

export const AUDIT = {
    pageSize: 50,
    maxPageSize: 200,
    retentionYears: 7,
    readers: {
        platform: ["internal.admin"],
        organisation: ["internal.admin", "internal.support"],
        carrier: ["internal.compliance", "internal.admin"],
        user: ["internal.admin"],
        load: ["internal.ops", "internal.admin"],
    },
} as const satisfies { pageSize: number; maxPageSize: number; retentionYears: number; readers: Record<AuditQuery["scope"], readonly RoleKey[]> };

export const VETTING = {
    staleMs: 60_000,
    slowSourceMs: 5_000,
    noteMax: 2_000,
    signalNoteMax: 1_000,
    dateTimeFormat: "d MMM yyyy, h:mm a",
    dateFormat: "d MMM yyyy",
} as const;

export const DECISIONS_BY_STATUS: Record<VettingStatus, readonly VettingDecision[]> = {
    NotStarted: [],
    InProgress: ["requestInfo", "reject", "defer"],
    PendingReview: ["approve", "requestInfo", "reject", "defer"],
    InfoRequested: ["approve", "requestInfo", "reject", "defer"],
    Approved: ["suspend"],
    Suspended: ["reinstate", "reject"],
    Rejected: [],
};

export const REASONS_BY_DECISION: Record<VettingDecision, readonly VettingReason[]> = {
    approve: ["verified", "conditionalAccepted"],
    requestInfo: ["documentsMissing", "insuranceBelowMinimum", "identityMismatch", "other"],
    reject: ["authorityInactive", "insuranceBelowMinimum", "identityMismatch", "fraudSuspected", "unsatisfactoryRating", "outOfService", "other"],
    suspend: ["insuranceBelowMinimum", "authorityInactive", "outOfService", "unsatisfactoryRating", "fraudSuspected", "other"],
    reinstate: ["causeResolved"],
    defer: ["sourceUnavailable", "other"],
};

export const REQUESTABLE: readonly VettingRequestedKey[] = ["authority", "company", "insuranceCertificate", "w9", "carrierAgreement", "payout"];

export const DECIDED_STATUS: Record<Exclude<VettingDecision, "defer">, VettingStatus> = {
    approve: "Approved",
    requestInfo: "InfoRequested",
    reject: "Rejected",
    suspend: "Suspended",
    reinstate: "Approved",
};

export const BOOKED_STATUSES: readonly LoadStatus[] = ["Booked", "Dispatched", "AtPickup", "InTransit", "AtDelivery"];

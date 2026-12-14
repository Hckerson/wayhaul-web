import type { routes } from "@/lib/contract/routes";
import type { AuditEntryDto, CarrierVettingDto, VettingDecisionInputDto, VettingMismatchDto, VettingSafetyDto, VettingSignalDto } from "@/lib/contract/schemas";

export type VettingDecision = VettingDecisionInputDto["decision"];
export type VettingReason = VettingDecisionInputDto["reasonCode"];
export type VettingStatus = CarrierVettingDto["status"];
export type VettingRequestedKey = VettingDecisionInputDto["requested"][number];
export type AuditAction = AuditEntryDto["action"];
export type AuditQuery = Parameters<typeof routes.auditList>[0];

export interface MockVettingSafety extends Omit<VettingSafetyDto, "ratedAt" | "outOfServiceSince"> {
    ratedDaysAgo: number | null;
    outOfServiceDaysAgo: number | null;
}

export interface MockVettingSignal extends Omit<VettingSignalDto, "version" | "reviewed"> {
    rivalReview?: { byName: string; note: string };
}

export interface MockVettingSeed {
    safety: MockVettingSafety;
    history: readonly { event: string; daysAgo: number }[];
    mismatches?: readonly VettingMismatchDto[];
    signals: readonly MockVettingSignal[];
    sourceDown?: { fetchedDaysAgo: number };
    rivalDecision?: { byName: string; decision: VettingDecision; reasonCode: VettingReason; note: string };
}

export interface MockAuditSeed {
    scope: AuditQuery["scope"];
    scopeId: string;
    action: AuditAction;
    actorEmail: string;
    hoursAgo: number;
    target: AuditEntryDto["target"];
    reason: string | null;
    changes: AuditEntryDto["changes"];
}

export interface VettingDecisionForm {
    decision: VettingDecision | null;
    reasonCode: VettingReason | null;
    note: string;
    requested: VettingRequestedKey[];
    conditionalReason: string;
}

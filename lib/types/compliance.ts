import type { routes } from "@/lib/contract/routes";
import type { AuditEntryDto, CarrierVettingDto, MonitoringEventDto, VettingDecisionInputDto, VettingMismatchDto, VettingSafetyDto, VettingSignalDto } from "@/lib/contract/schemas";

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

export type MonitoringType = MonitoringEventDto["type"];
export type VettingQueueQuery = NonNullable<Parameters<typeof routes.complianceQueue>[0]>;
export type VettingQueueStatus = NonNullable<VettingQueueQuery["status"]>;
export type MonitoringQuery = NonNullable<Parameters<typeof routes.complianceMonitoring>[0]>;

export interface MockMonitoringSeed {
    organisation: string;
    type: MonitoringType;
    detail: string;
    daysAgo: number;
    source: MonitoringEventDto["source"];
}

export interface MockMonitoringAck {
    organisation: string;
    type: MonitoringType;
    byName: string;
    hoursAgo: number;
    note: string;
}

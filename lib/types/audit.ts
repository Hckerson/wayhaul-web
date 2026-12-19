import type { AuditEntryDto } from "@/lib/contract/schemas";

export type AuditActorType = AuditEntryDto["actorType"];

export interface MockOrgAuditSeed {
    organisation: string;
    actorEmail?: string;
    actorName?: string;
    actorRole?: string;
    actorType: AuditActorType;
    viewAsBy?: string;
    apiKeyLabel?: string;
    hoursAgo: number;
    action: AuditEntryDto["action"];
    target: AuditEntryDto["target"];
    reason?: string;
    changes?: AuditEntryDto["changes"];
}

export interface AuditFilters {
    actor?: string;
    actorType?: AuditActorType;
    action?: AuditEntryDto["action"];
    targetType?: string;
    targetId?: string;
    from?: string;
    to?: string;
}

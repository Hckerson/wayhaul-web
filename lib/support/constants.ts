import { TIME_MS } from "@/lib/constants";
import { handOffTicketDtoSchema, ticketStatusChangeDtoSchema } from "@/lib/contract/schemas";
import type { RoleKey, SignalTone, TicketStatus, TicketUrgency } from "@/lib/types";

export const TICKET_CATEGORIES = ["account", "loads", "billing", "claims", "technical", "other"] as const;

export const TICKET_STATUS_TONES: Record<TicketStatus, SignalTone> = { open: "neutral", waiting: "warning", resolved: "success", escalated: "info" };

export const TICKET_LIMITS = { subject: 120, description: 4000, load: 32 } as const;

export const TICKET_DRAFT = { key: "haulr.support.draft", maxAgeDays: 30 } as const;

export const TICKET_REFERENCE_PREFIX = "TKT-";

export const SUPPORT_ROLES = ["internal.support"] as const satisfies readonly RoleKey[];

export const SUPPORT_CONSOLE = {
    queueRefreshMs: TIME_MS.minute,
    pageSize: 50,
    pageMax: 200,
    reasonMax: 500,
    noteMax: 4000,
    lookupMax: 254,
    ticketParam: "ticket",
    nearBreachMinutes: 10,
    recentLoads: 10,
} as const;

export const RESPONSE_TARGETS: Record<TicketUrgency, { minutes: number } | { businessDays: number }> = { urgent: { minutes: 15 }, high: { minutes: 120 }, normal: { businessDays: 1 } };

export const HANDOFF_TEAMS = handOffTicketDtoSchema.shape.team.options;

export const SETTABLE_TICKET_STATUSES = ticketStatusChangeDtoSchema.shape.status.options;

export const VIEW_AS = {
    minutes: 60,
    warnMinutes: 5,
    stateRefreshMs: 30 * TIME_MS.second,
    endedParam: "viewAs",
} as const;

export const VIEW_AS_REASONS = { readOnly: "viewAsReadOnly", blocked: "viewAsBlocked", ended: "viewAsEnded" } as const;

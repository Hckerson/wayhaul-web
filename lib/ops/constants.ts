import { resolveExceptionDtoSchema } from "@/lib/contract/schemas";
import { EXCEPTION_TYPES } from "@/lib/enums/exception-type";
import { ROLE_KEYS } from "@/lib/enums/role-key";
import type { ExceptionQuery, ExceptionType, RoleKey } from "@/lib/types";

export const DECLINE_REASONS = ["noCapacity", "outsideNetwork", "freightRestricted", "datesUnworkable", "other"] as const;

export const QUOTE_STATUSES = ["requested", "priced", "declined"] as const;

export const QUOTE_DUE = ["overdue", "today"] as const;

export const QUOTE_DESK = {
    pollMs: 30_000,
    responseHours: 2,
    staleMinutes: 2,
    warnMinutes: [15, 5],
    textMax: 500,
    comparablesMax: 8,
    validityStepHours: [1, 2, 4, 8, 12, 24],
} as const;

export const QUOTE_SHORTCUTS = { next: "j", previous: "k", claim: "c", release: "r" } as const;

export const QUOTE_PARAMS = { request: "request", status: "status", equipment: "equipment", due: "due" } as const;

export const EXCEPTION_QUEUE = { pollMs: 15_000, staleSeconds: 60, pageSize: 50, pageMax: 200, noteMax: 2000 } as const;

export const EXCEPTION_OWNERS = ["mine", "unclaimed"] as const satisfies readonly NonNullable<ExceptionQuery["owner"]>[];

export const EXCEPTION_AGES = ["hour", "day"] as const satisfies readonly NonNullable<ExceptionQuery["age"]>[];

export const EXCEPTION_REASONS = resolveExceptionDtoSchema.shape.reasonCode.options;

export const EXCEPTION_SCOPES: Partial<Record<RoleKey, readonly ExceptionType[]>> = {
    "internal.ops": EXCEPTION_TYPES,
    "internal.finance": ["detention"],
    "internal.compliance": ["complianceChange"],
};

export const EXCEPTION_ROLES = ROLE_KEYS.filter((role) => EXCEPTION_SCOPES[role] !== undefined);

export const EXCEPTION_SHORTCUTS = { next: "j", previous: "k", claim: "c", resolve: "r", help: "?" } as const;

export const EXCEPTION_PARAMS = { exception: "exception", type: "type", severity: "severity", owner: "owner", age: "age" } as const;

export const EXCEPTION_SHORTCUT_STORAGE = "haulr.exception-shortcuts";

export const EXCEPTION_TONU_CENTS = 25_000;

export const OPS_DASHBOARD = {
    refreshMs: 30_000,
    staleMinutes: 5,
    riskHours: 24,
    pageSize: 50,
    pageMax: 200,
    retenderMax: 100,
    shiftHours: 8,
    weekDays: 7,
    riskBands: { high: 70, medium: 40 },
    wallStorage: "haulr:ops-wall",
} as const;

export const OPS_DASHBOARD_ROLES = ["internal.ops", "internal.admin"] as const satisfies readonly RoleKey[];

export const OPS_ACTOR_ROLES = ["internal.ops"] as const satisfies readonly RoleKey[];

export const AGENT_METRIC_PERIODS = ["shift", "7d"] as const;

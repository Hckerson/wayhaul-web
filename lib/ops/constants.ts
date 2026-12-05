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

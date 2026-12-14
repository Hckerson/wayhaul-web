import type { MockAgentActivity } from "@/lib/types";

export const MOCK_OPS_DASHBOARD = {
    messages: {
        forbidden: "Operations dashboard is for operations staff",
        readOnly: "Your role can view the operations dashboard but not act on it",
        invalid: "Validation failed",
    },
    attention: {
        assigned: "{type} on this load is yours to work",
        quote: "Custom quote waiting for a price",
        detention: "Detention of {amount} waiting for approval",
    },
} as const;

export const MOCK_AGENT_ACTIVITY: Record<string, readonly MockAgentActivity[]> = {
    usr_ops: [
        { claimedMinutesAgo: 410, resolvedMinutesAgo: 372 },
        { claimedMinutesAgo: 300, resolvedMinutesAgo: 281 },
        { claimedMinutesAgo: 190, resolvedMinutesAgo: 120 },
        { claimedMinutesAgo: 95, resolvedMinutesAgo: null },
        { claimedMinutesAgo: 1500, resolvedMinutesAgo: 1440 },
        { claimedMinutesAgo: 2950, resolvedMinutesAgo: 2905 },
        { claimedMinutesAgo: 4400, resolvedMinutesAgo: 4310 },
        { claimedMinutesAgo: 10500, resolvedMinutesAgo: 10420 },
        { claimedMinutesAgo: 11200, resolvedMinutesAgo: 11130 },
    ],
    usr_ops2: [{ claimedMinutesAgo: 2000, resolvedMinutesAgo: 1960 }],
};

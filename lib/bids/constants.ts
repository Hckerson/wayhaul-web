import { TIME_MS } from "@/lib/constants";
import type { BidStatus } from "@/lib/types";

export const BIDDING = {
    refreshMs: 20 * TIME_MS.second,
    staleMs: 60 * TIME_MS.second,
    maxRounds: 3,
    noteMax: 500,
    expiringMs: TIME_MS.hour,
    minExpiryMs: 15 * TIME_MS.minute,
    defaultExpiryHours: 4,
    compareMax: 4,
} as const;

export const OPEN_BIDS: readonly BidStatus[] = ["Submitted", "Countered", "PendingApproval"];

export const BID_SORTS = ["amount", "difference", "expiry", "score"] as const;

export const BID_DECISIONS = ["accept", "counter", "decline", "approve", "reject"] as const;

export const CARRIER_DECISIONS = ["accept", "counter", "withdraw"] as const;

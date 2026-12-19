import { notificationDtoSchema } from "@/lib/contract/schemas";
import type { NotificationEvent } from "@/lib/types";

export const NOTIFICATION_EVENTS = notificationDtoSchema.shape.event.options;

export const NOTIFICATION_FEED = { pageSize: 50, selectMax: 200, countCap: 99, announceMs: 60_000 } as const;

export const NOTIFICATION_PARAMS = { unread: "unread", event: "event" } as const;

export const NOTIFICATION_GROUPS = {
    loads: ["loadPosted", "loadBooked", "etaChanged", "trackingStale", "checkCallRequested", "podVerified", "podRejected"],
    bidding: ["bidReceived", "bidAccepted", "bidDeclined", "tenderOffered", "quotePriced", "quoteDeclined"],
    changes: ["amendmentProposed", "amendmentAnswered", "amendmentLapsed"],
    approvals: ["approvalRequested", "approvalDecided"],
    billing: ["invoiceIssued", "invoiceDue"],
    other: ["messageReceived", "exceptionHandedOff", "complianceChanged", "exportReady", "securityChanged", "auditExported"],
} as const satisfies Record<string, readonly NotificationEvent[]>;

export const NOTIFICATION_GROUP_KEYS = ["loads", "bidding", "changes", "approvals", "billing", "other"] as const satisfies readonly (keyof typeof NOTIFICATION_GROUPS)[];

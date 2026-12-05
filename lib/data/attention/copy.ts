import type { AttentionType } from "@/lib/types";

export const ATTENTION_COPY = {
    title: "Needs you",
    count: { one: "1 item needs you", other: "{count} items need you" },
    empty: "Nothing needs you right now.",
    checked: "Checked {age}",
    stale: "Last checked {age}. Refreshing failed.",
    retry: "Try again",
    due: "Due {time}",
    overdue: "Overdue since {time}",
    types: {
        needsAssignment: "Needs a driver",
        tenderAwaiting: "Tender waiting",
        counterOfferReceived: "Counter-offer",
        amendmentAwaiting: "Change requested",
        exceptionOnLoad: "Exception",
        podMissing: "Proof of delivery missing",
        documentExpiring: "Document expiring",
        uncoveredNearPickup: "Not covered",
        lateEta: "Running late",
        trackingException: "Tracking exception",
        podPending: "Proof of delivery pending",
        invoiceDue: "Invoice due",
        approvalAwaiting: "Waiting for your approval",
        approvalRequested: "Approval requested",
    } satisfies Record<AttentionType, string>,
} as const;

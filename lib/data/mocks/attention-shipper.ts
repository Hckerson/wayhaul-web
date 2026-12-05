export const MOCK_SHIPPER_ATTENTION = {
    uncoveredHours: 36,
    invoiceDueDays: 7,
    approvalHours: 24,
    reasons: {
        uncovered: "No carrier yet. Pickup in {city} opens soon.",
        late: "Running late to {city}.",
        silent: "No position for {minutes} min on the way to {city}.",
        podPending: "Delivered in {city}. Proof of delivery not in yet.",
        invoiceDue: "{amount} due for {load}.",
        approvalAwaiting: "Waiting for your approval to post.",
        approvalRequested: "Waiting for an approver.",
    },
} as const;

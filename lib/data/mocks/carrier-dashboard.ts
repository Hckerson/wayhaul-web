export const MOCK_ATTENTION = {
    subject: "{load} · {from} to {to}",
    insurance: "Insurance certificate",
    forbidden: "Your role doesn't see this queue",
    reasons: {
        needsAssignment: "Assign a driver and truck before pickup in {city}",
        tenderAwaiting: "Offered to you first, from {city}. Book it before the window closes, or decline to pass it on.",
        silent: "No position for {minutes} min on the way to {city}",
        late: "Running late to {city}",
        podMissing: "Delivered in {city}; upload the proof of delivery",
        documentExpiring: "Expires in {days} days. Booking and bidding stop if it lapses.",
    },
} as const;

export const MOCK_RECOMMENDATIONS = {
    truck: "Truck {unit}",
    nearMiles: 150,
    onTimeHours: 24,
    horizonHours: 72,
    perTruck: 2,
    offeredShare: 0.85,
    missing: "Not a recommendation for this carrier",
    gone: "This load is no longer posted",
    blocked: "Your organisation can't book loads right now",
} as const;

export const MOCK_AMENDMENTS: Partial<Record<string, { id: string; respondInHours: number }>> = {
    "HL-8TB3QF6N": { id: "AMD-8TB3-1", respondInHours: 6 },
    "HL-2FR7LM4X": { id: "AMD-2FR7-1", respondInHours: -3 },
};

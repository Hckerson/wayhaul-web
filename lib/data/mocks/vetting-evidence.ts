import type { MockAuditSeed, MockVettingSafety, MockVettingSeed, MockVettingSignal } from "@/lib/types";

const rates = { inspections: 18, vehicleOosRate: 14.2, driverOosRate: 3.1, nationalVehicleOosRate: 21.4, nationalDriverOosRate: 5.5 };
const SATISFACTORY: MockVettingSafety = { rating: "Satisfactory", ratedDaysAgo: 420, outOfService: false, outOfServiceDaysAgo: null, outOfServiceReason: null, ...rates };
const GRANTED = [{ event: "Common authority granted", daysAgo: 1460 }];

const vpn: MockVettingSignal = {
    id: "sig_network",
    kind: "network",
    severity: "low",
    title: "Signed up through a commercial VPN",
    explanation: "The account was created from an address range used by a VPN provider. Common for fleets with travelling office staff; no other signal agrees.",
    restricted: true,
};

export const MOCK_VETTING_DEFAULT: MockVettingSeed = { safety: SATISFACTORY, history: GRANTED, signals: [] };

export const MOCK_VETTING: Record<string, MockVettingSeed> = {
    summit: { safety: SATISFACTORY, history: GRANTED, signals: [vpn] },
    redrock: {
        safety: {
            ...SATISFACTORY,
            rating: "Unsatisfactory",
            ratedDaysAgo: 40,
            outOfService: true,
            outOfServiceDaysAgo: 12,
            outOfServiceReason: "Imminent hazard order after a failed compliance review",
            vehicleOosRate: 38.5,
            driverOosRate: 9.8,
        },
        history: [...GRANTED, { event: "Out-of-service order issued", daysAgo: 12 }],
        signals: [],
    },
    lowland: { safety: { ...SATISFACTORY, rating: "Conditional", ratedDaysAgo: 90, vehicleOosRate: 24.9 }, history: GRANTED, signals: [] },
    copperline: {
        safety: SATISFACTORY,
        history: [...GRANTED, { event: "Mailing address changed", daysAgo: 6 }, { event: "Contact phone changed", daysAgo: 5 }],
        mismatches: [
            { field: "legalName", submitted: "Copperline Transport Group", registry: "COPPERLINE TRANSPORT CO" },
            { field: "address", submitted: "88 Commerce Ct, Reno, NV 89502", registry: "700 Smelter Way, Butte, MT 59701" },
        ],
        signals: [
            {
                id: "sig_identity",
                kind: "identity",
                severity: "high",
                title: "Contact email domain doesn't match the registered carrier",
                explanation: "The registry lists copperlinetransport.com; the applicant uses copperline-transport.example, registered nine days ago. Typical of authority impersonation.",
                restricted: false,
                rivalReview: { byName: "Nadia Romero", note: "Called the registered number; the owner hadn't heard of this application." },
            },
            {
                id: "sig_duplicate",
                kind: "duplicate",
                severity: "medium",
                title: "Bank account matches another carrier",
                explanation: "The payout account ending 4590 is also attached to Tamarack Line, rejected in October for identity mismatch.",
                restricted: false,
            },
            {
                ...vpn,
                id: "sig_device",
                kind: "device",
                severity: "medium",
                title: "Device seen on three other applications",
                explanation: "The same browser fingerprint opened three carrier applications this month under different names.",
            },
        ],
    },
    foxglove: { safety: SATISFACTORY, history: GRANTED, signals: [], sourceDown: { fetchedDaysAgo: 3 } },
    talon: { safety: SATISFACTORY, history: GRANTED, signals: [], rivalDecision: { byName: "Nadia Romero", decision: "approve", reasonCode: "verified", note: "Authority, insurance and identity all check out." } },
    quarry: { safety: SATISFACTORY, history: [...GRANTED, { event: "Insurance filing cancelled", daysAgo: 13 }], signals: [] },
};

const decided = (scopeId: string, label: string, hoursAgo: number, action: MockAuditSeed["action"], before: string, after: string, reason: string): MockAuditSeed => ({
    scope: "carrier",
    scopeId,
    action,
    actorEmail: "compliance@haulr.test",
    hoursAgo,
    target: { type: "carrier", id: scopeId, label },
    reason,
    changes: [{ field: "Compliance status", before, after }],
});

export const MOCK_AUDIT_SEEDS: readonly MockAuditSeed[] = [
    decided("harrow", "Harrow Trucking", 1, "vetting.more_info_requested", "PendingReview", "InfoRequested", "Documents missing: the W-9 is unsigned."),
    decided("quarry", "Quarry Road Haulage", 310, "vetting.decided", "Approved", "Suspended", "Insurance below minimum: auto liability lapsed on 1 December 2026."),
    decided("quarry", "Quarry Road Haulage", 4000, "vetting.decided", "PendingReview", "Approved", "Verified: authority, insurance and identity checked."),
    decided("ridgeway", "Ridgeway Haulage", 9000, "vetting.decided", "PendingReview", "Approved", "Verified: authority, insurance and identity checked."),
];

export const MOCK_VETTING_TEXT = {
    forbidden: "Only compliance reviewers can vet carriers",
    missing: "No carrier application found",
    stale: "This review changed since you opened it",
    decidedMeanwhile: "{name} recorded “{decision}” on this carrier meanwhile",
    signalReviewed: "{name} reviewed this signal meanwhile",
    notAllowed: "That decision isn't available for this carrier",
    blocked: "Approval is refused while the safety rating is Unsatisfactory or an out-of-service order is active",
    conditional: "Accepting a Conditional rating needs a recorded reason",
    exceptionRule: "Carrier suspended by compliance: {reason}",
    blockedReason: "The carrier is not eligible to book",
    exceptionEvidence: "{carrier} can't haul this load until reinstated",
    decisions: { approve: "Approve", requestInfo: "Request information", reject: "Reject", suspend: "Suspend", reinstate: "Reinstate", defer: "Defer" },
} as const;

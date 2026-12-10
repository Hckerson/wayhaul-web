import { MOCK_AMENDMENTS } from "@/lib/data/mocks/carrier-dashboard";
import type { MockAmendmentSeed } from "@/lib/types";

const summary = (loadId: string, fallback: { id: string; respondInHours: number }) => MOCK_AMENDMENTS[loadId] ?? fallback;

export const MOCK_AMENDMENT_TEXT = {
    stopTypes: { pickup: "Pickup", delivery: "Delivery" },
    equipment: "Equipment",
    weight: "Weight",
    rateConfirmation: "Rate confirmation {load} v{version}.pdf",
    released: "Carrier declined amendment {amendment} and released the load",
    attention: "{shipper} asked to change this load. Until you answer, the current rate confirmation governs.",
    messages: {
        missing: "Amendment not found",
        closed: "This amendment was already answered, withdrawn or lapsed",
        stale: "The amendment was revised after you opened it",
        signer: "Type your full name exactly as it appears on your account",
        blocked: "This amendment can no longer be accepted",
        forbidden: "Only the booked carrier's dispatchers and admins can answer this",
        withdraw: "Only the shipper or Haulr operations can withdraw this",
    },
} as const;

export const MOCK_AMENDMENT_SEEDS: readonly MockAmendmentSeed[] = [
    {
        ...summary("HL-8TB3QF6N", { id: "AMD-8TB3-1", respondInHours: 6 }),
        loadId: "HL-8TB3QF6N",
        proposer: "usr_dispatch",
        proposedHoursAgo: 2,
        material: true,
        status: "open",
        changes: [
            { kind: "addStop", facility: "mem", type: "delivery", at: 1, opensInHours: 24 },
            { kind: "window", stop: -1, shiftHours: 3 },
            { kind: "weight", deltaLb: 2_400 },
            { kind: "text", id: "stop-off", label: "Stop-off charge", from: null, to: "$150 for the Memphis drop" },
        ],
        shipperDeltaCents: 24_000,
        carrierDeltaCents: 20_000,
    },
    {
        ...summary("HL-2FR7LM4X", { id: "AMD-2FR7-1", respondInHours: -3 }),
        loadId: "HL-2FR7LM4X",
        proposer: "usr_dispatch",
        proposedHoursAgo: 9,
        material: true,
        status: "open",
        changes: [
            { kind: "window", stop: 0, shiftHours: -2 },
            { kind: "text", id: "temperature", label: "Temperature range", from: "-5 to 0 °F", to: "-10 to -5 °F" },
        ],
        shipperDeltaCents: 10_000,
        carrierDeltaCents: 8_500,
    },
    {
        id: "AMD-6WB2-1",
        loadId: "HL-6WB2KQ9D",
        proposer: "usr_dispatch",
        proposedHoursAgo: 1,
        respondInHours: 20,
        material: false,
        status: "open",
        changes: [{ kind: "text", id: "po", label: "PO number", from: "PO-88311", to: "PO-88311-A" }],
        shipperDeltaCents: 0,
        carrierDeltaCents: 0,
        revision: {
            afterMinutes: 2,
            changes: [
                { kind: "text", id: "po", label: "PO number", from: "PO-88311", to: "PO-88311-A" },
                { kind: "text", id: "delivery-reference", label: "Delivery reference", from: null, to: "DOCK 7" },
            ],
            shipperDeltaCents: 0,
            carrierDeltaCents: 0,
        },
    },
    {
        id: "AMD-9TQ3-1",
        loadId: "HL-9TQ3VD6J",
        proposer: "usr_dispatch",
        proposedHoursAgo: 1,
        respondInHours: 10,
        material: true,
        status: "pendingApproval",
        changes: [
            { kind: "text", id: "service", label: "Service", from: "Solo driver", to: "Expedited team drivers" },
            { kind: "text", id: "oversize", label: "Oversize", from: null, to: "Oversize permit and pilot car through Utah" },
            { kind: "text", id: "tarps", label: "Tarping", from: null, to: "Required, $250" },
        ],
        shipperDeltaCents: 465_000,
        carrierDeltaCents: 395_000,
    },
    {
        id: "AMD-7K2M-1",
        loadId: "HL-7K2M9QXA",
        proposer: "usr_dispatch",
        proposedHoursAgo: 26,
        respondInHours: 4,
        material: false,
        status: "accepted",
        decidedHoursAgo: 22,
        decidedBy: "usr_carrier",
        changes: [{ kind: "text", id: "delivery-reference", label: "Delivery reference", from: null, to: "DOCK 4" }],
        shipperDeltaCents: 0,
        carrierDeltaCents: 0,
    },
];

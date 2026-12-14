import { CARRIER_DASHBOARD } from "@/lib/carrier/constants";

interface DeductionSeed {
    label: string;
    reason: string;
    amountCents: number;
}

const FAILED_PAYOUTS: Partial<Record<string, readonly string[]>> = { ridgeway: ["HL-5RT8VK3M"] };

export const MOCK_DEDUCTIONS: Partial<Record<string, readonly DeductionSeed[]>> = {
    "HL-3VP9KM2T": [{ label: "Lumper fee", reason: "Paid by the receiver at delivery and charged back to the carrier.", amountCents: 7_500 }],
    "HL-8DS6WJ4L": [{ label: "Late delivery", reason: "Arrived 3 h after the delivery window closed.", amountCents: 15_000 }],
    "HL-7PA4XC8E": [{ label: "Pallet exchange", reason: "12 pallets not returned at pickup.", amountCents: 9_600 }],
};

export const MOCK_SETTLEMENTS = {
    businessDays: CARRIER_DASHBOARD.payoutBusinessDays,
    quickPayPercent: 2.5,
    arrivalHours: 2,
    dueDays: 1,
    failed: FAILED_PAYOUTS,
    failureReason: "The bank returned the payout because the account on file is closed.",
    outageLoad: "HL-3VP9KM2T",
    claims: {
        label: "Claim {id}",
        reason: "Resolved {type} claim on this load.",
        reduced: "{reason} Reduced by {amount} after a resolved claim.",
    },
    remittanceFileName: "haulr-remittances-{date}.csv",
    remittanceColumns: ["Settlement", "Load", "Shipper", "Status", "Expected", "Paid", "Gross", "Deductions", "Net"],
    messages: {
        forbidden: "Only carrier accounts have settlements",
        adminOnly: "Only a carrier admin can do this",
        missing: "Settlement not found",
    },
} as const;

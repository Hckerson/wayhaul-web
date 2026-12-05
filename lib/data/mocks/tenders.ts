import type { FleetPlaceDto } from "@/lib/contract/schemas";
import type { TenderFallback } from "@/lib/types";

interface RuleSeed {
    id: string;
    organisation: string;
    origin: FleetPlaceDto;
    destination: FleetPlaceDto;
    carriers: string[];
    windowMinutes: number;
    fallback: TenderFallback;
}

export const MOCK_PREFERRED: Partial<Record<string, readonly { carrier: string; addedDaysAgo: number; addedBy: string }[]>> = {
    northline: [
        { carrier: "ridgeway", addedDaysAgo: 140, addedBy: "Dana Okafor" },
        { carrier: "blueMesa", addedDaysAgo: 60, addedBy: "Dana Okafor" },
    ],
};

export const MOCK_TENDER_RULES: readonly RuleSeed[] = [
    { id: "tr_chi_dal", organisation: "northline", origin: { city: "Chicago", region: "IL" }, destination: { city: "Dallas", region: "TX" }, carriers: ["ridgeway", "blueMesa"], windowMinutes: 15, fallback: "openMarket" },
    { id: "tr_bnx_bos", organisation: "northline", origin: { city: "Bronx", region: "NY" }, destination: { city: "Boston", region: "MA" }, carriers: ["blueMesa", "ridgeway"], windowMinutes: 60, fallback: "openMarket" },
    { id: "tr_atl_mia", organisation: "northline", origin: { city: "Atlanta", region: "GA" }, destination: { city: "Doral", region: "FL" }, carriers: ["blueMesa"], windowMinutes: 30, fallback: "none" },
];

export const MOCK_TENDERS = {
    seeded: { loadId: "HL-7QJ5LC3W", rule: "tr_bnx_bos", startedMinutesAgo: 8 },
    ineligible: "Compliance hold: this carrier can't book loads right now",
    messages: {
        forbidden: "Only a shipper admin can change preferred carriers",
        missing: "Not found",
        duplicateCarrier: "This carrier is already preferred",
        duplicateRule: "A rule for this lane already exists",
        stale: "Another admin changed this rule",
        accepted: "The tender was already accepted",
        notHolder: "This load isn't offered to you right now",
        none: "This load has no preferred waterfall",
    },
} as const;

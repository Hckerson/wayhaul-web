import type { MockQuoteRequestSeed } from "@/lib/types";

export const MOCK_QUOTE_POLICY = { marginFloorPercent: 8, validityDefaultHours: 4, validityCapHours: 24, responseHours: 2 } as const;

export const MOCK_QUOTE_MARKET = { source: "Haulr lane index", ageMinutes: 95, spread: 0.12, radiusMiles: 150 } as const;

export const MOCK_OTHER_AGENT = { id: "usr_ops_jordan", name: "Jordan Lee" } as const;

export const MOCK_QUOTE_REQUESTER = "dispatch@northline.example";

export const MOCK_QUOTE_MESSAGES = {
    missing: "Quote request not found",
    open: "This draft already has an open custom quote request",
    closed: "This request is no longer open",
    claimed: "{name} is working on this request",
    notYours: "Claim this request before answering it",
    stale: "The request changed since you opened it",
    floor: "The margin is below the {floor}% floor",
    cap: "Validity can't exceed {hours} hours",
    eligible: "This draft can still be priced instantly",
} as const;

export const MOCK_QUOTE_REQUESTS: readonly MockQuoteRequestSeed[] = [
    {
        id: "cqr_frozen_oak",
        draftId: "HL-CQ2RA7TL",
        lane: ["ind", "oak"],
        equipment: "reefer",
        commodity: "Frozen berries",
        weightLb: 38_000,
        pallets: 20,
        tempF: [-10, 0],
        pickupInHours: 30,
        requestedMinutesAgo: 70,
        reason: "lowConfidence",
        instantConfidence: "low",
        note: "Receiver closes at 3 pm local; the driver must call ahead.",
        claimedByOther: false,
    },
    {
        id: "cqr_fixtures_pdx",
        draftId: "HL-CQ5NY8SE",
        lane: ["mia", "pdx"],
        equipment: "dry-van",
        commodity: "Retail fixtures",
        weightLb: 24_000,
        pallets: 18,
        tempF: null,
        pickupInHours: 54,
        requestedMinutesAgo: 135,
        reason: "unserviceable",
        instantConfidence: null,
        note: null,
        claimedByOther: false,
    },
    {
        id: "cqr_parts_hou",
        draftId: "HL-CQ7HD3VX",
        lane: ["bos", "hou"],
        equipment: "dry-van",
        commodity: "Auto parts",
        weightLb: 31_500,
        pallets: 22,
        tempF: null,
        pickupInHours: 22,
        requestedMinutesAgo: 35,
        reason: "unavailable",
        instantConfidence: null,
        note: "Pricing was down when we tried. Same lane as last week.",
        claimedByOther: true,
    },
    {
        id: "cqr_coils_phx",
        draftId: "HL-CQ9PX4FB",
        lane: ["pit", "phx"],
        equipment: "flatbed",
        commodity: "Steel coils",
        weightLb: 44_000,
        pallets: null,
        tempF: null,
        pickupInHours: 46,
        requestedMinutesAgo: 12,
        reason: "lowConfidence",
        instantConfidence: "low",
        note: "Tarps required.",
        claimedByOther: false,
    },
];

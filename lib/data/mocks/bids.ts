import type { BidScorecardDto } from "@/lib/contract/schemas";
import type { MockBidSpec } from "@/lib/types";

export const MOCK_BID_POLICY = { minShare: 0.6, maxShare: 1.6 } as const;

export const MOCK_BIDS: readonly MockBidSpec[] = [
    {
        id: "bid_7QJ_bluemesa",
        load: "HL-7QJ5LC3W",
        carrier: "blueMesa",
        offers: [{ actor: "carrier", amountCents: 101_000, minutesAgo: 95, note: "Team truck free in the Bronx tomorrow morning; can load early." }],
        expiresInMinutes: 18 * 60,
    },
    {
        id: "bid_7QJ_ridgeway",
        load: "HL-7QJ5LC3W",
        carrier: "ridgeway",
        offers: [
            { actor: "carrier", amountCents: 115_000, minutesAgo: 240, note: "Liftgate on board." },
            { actor: "shipper", amountCents: 106_250, minutesAgo: 50 },
        ],
        expiresInMinutes: 20 * 60,
    },
    {
        id: "bid_2ZM_granite",
        load: "HL-2ZM8KV5R",
        carrier: "granite",
        offers: [{ actor: "carrier", amountCents: 89_000, minutesAgo: 120 }],
        expiresInMinutes: 40,
    },
    {
        id: "bid_5TB_bluemesa",
        load: "HL-5TB8XN4R",
        carrier: "blueMesa",
        offers: [{ actor: "carrier", amountCents: 528_000, minutesAgo: 70, note: "Dedicated team, delivers a day early." }],
        expiresInMinutes: 10 * 60,
    },
    {
        id: "bid_5TB_ridgeway",
        load: "HL-5TB8XN4R",
        carrier: "ridgeway",
        offers: [{ actor: "carrier", amountCents: 535_000, minutesAgo: 120, note: "Two drivers, tracked end to end." }],
        expiresInMinutes: 8 * 60,
        pending: { requestedBy: "dispatch@northline.example", approvalId: "apr_bid_5TB" },
    },
    {
        id: "bid_5TB_granite",
        load: "HL-5TB8XN4R",
        carrier: "granite",
        offers: [{ actor: "carrier", amountCents: 478_000, minutesAgo: 30 }],
        expiresInMinutes: 6 * 60,
    },
];

export const MOCK_SCORECARDS: Readonly<Record<string, BidScorecardDto>> = {
    blueMesa: { onTimePercent: 96, deliveredLoads: 212, loadsWithYou: 14, rating: 4.7, ratingCount: 88 },
    ridgeway: { onTimePercent: 93, deliveredLoads: 540, loadsWithYou: 41, rating: 4.5, ratingCount: 203 },
    granite: { onTimePercent: null, deliveredLoads: 3, loadsWithYou: 0, rating: null, ratingCount: 1 },
};

export const MOCK_BID_MESSAGES = {
    missing: "Bid not found",
    booked: "This load was booked by {carrier}.",
    closed: "This bid was {state} by {name}.",
    expired: "This bid expired.",
    turn: "It's the carrier's turn on this bid.",
    shipperTurn: "It's the shipper's turn on this bid.",
    rounds: "This bid has reached its {max}-round limit. Accept or decline it.",
    range: "Enter an amount between {min} and {max}.",
    expiry: "Choose an expiry between 15 minutes from now and pickup at {pickup}.",
    open: "You already have an open bid on this load.",
    gone: "This load is no longer open for bids.",
    changed: "This bid changed while you were looking at it.",
    pending: "Another acceptance on this bid is waiting for approval.",
    blocked: "Your account can't bid right now.",
} as const;

import type { BidDto, BidHistoryEntryDto } from "@/lib/contract/schemas";
import type { BID_DECISIONS, BID_SORTS, CARRIER_DECISIONS } from "@/lib/bids/constants";
import type { BidStatus } from "./enums";

export type BidActor = BidHistoryEntryDto["actor"];

export type BidSort = (typeof BID_SORTS)[number];

export type BidDecision = (typeof BID_DECISIONS)[number];

export type CarrierBidDecision = (typeof CARRIER_DECISIONS)[number];

export interface BidAsk {
    bid: BidDto;
    decision: BidDecision;
}

export interface MockBid {
    id: string;
    loadId: string;
    carrier: string;
    state: BidStatus;
    expiresAt: string;
    note: string | null;
    version: number;
    history: BidHistoryEntryDto[];
    requestedBy: string | null;
    approvalId: string | null;
    decidedBy: string | null;
    reason: string | null;
    keys: string[];
}

export interface MockBidOffer {
    actor: BidActor;
    amountCents: number;
    minutesAgo: number;
    note?: string;
}

export interface MockBidSpec {
    id: string;
    load: string;
    carrier: string;
    offers: readonly MockBidOffer[];
    expiresInMinutes: number;
    pending?: { requestedBy: string; approvalId: string };
}

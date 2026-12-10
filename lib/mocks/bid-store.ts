import { TIME_MS } from "@/lib/constants";
import type { BoardBidDto } from "@/lib/contract/schemas";
import { OPEN_BIDS } from "@/lib/bids/constants";
import { MOCK_BIDS } from "@/lib/data/mocks/bids";
import type { MockBid, MockBidSpec } from "@/lib/types";

const holder = globalThis as typeof globalThis & { haulrBids?: Map<string, MockBid> };

const minutesFrom = (now: number, minutes: number) => new Date(now + minutes * TIME_MS.minute).toISOString();

const bidFrom = ({ id, load, carrier, offers, expiresInMinutes, pending }: MockBidSpec, now: number): MockBid => ({
    id,
    loadId: load,
    carrier,
    state: pending ? "PendingApproval" : offers[offers.length - 1].actor === "carrier" ? "Submitted" : "Countered",
    expiresAt: minutesFrom(now, expiresInMinutes),
    note: offers[0].note ?? null,
    version: offers.length,
    history: offers.map(({ actor, amountCents, minutesAgo, note }, index) => ({ round: index + 1, actor, amountCents, at: minutesFrom(now, -minutesAgo), note: note ?? null })),
    requestedBy: pending?.requestedBy ?? null,
    approvalId: pending?.approvalId ?? null,
    decidedBy: null,
    reason: null,
    keys: [],
});

export const isOpen = (bid: Pick<MockBid, "state">) => OPEN_BIDS.includes(bid.state);

export const amountOf = (bid: MockBid) => bid.history[bid.history.length - 1].amountCents;

export const bidStore = () => {
    const store = (holder.haulrBids ??= new Map());
    const now = new Date().getTime();
    MOCK_BIDS.filter((spec) => !store.has(spec.id)).forEach((spec) => store.set(spec.id, bidFrom(spec, now)));
    store.forEach((bid) => {
        if (!isOpen(bid) || Date.parse(bid.expiresAt) > now) return;
        Object.assign(bid, { state: "Expired", version: bid.version + 1, decidedBy: null });
    });
    return store;
};

export const bidsOn = (loadId: string) => [...bidStore().values()].filter((bid) => bid.loadId === loadId);

export const latestBid = (loadId: string, carrier: string) => bidsOn(loadId).filter((bid) => bid.carrier === carrier).at(-1) ?? null;

export const boardBidOf = (loadId: string, carrier: string): BoardBidDto | null => {
    const bid = latestBid(loadId, carrier);
    return bid && isOpen(bid) ? { amountCents: amountOf(bid), state: bid.state } : null;
};

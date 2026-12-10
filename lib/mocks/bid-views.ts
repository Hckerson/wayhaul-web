import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { BidDto } from "@/lib/contract/schemas";
import { BIDDING } from "@/lib/bids/constants";
import { turnOf } from "@/lib/bids/state";
import { MOCK_BID_MESSAGES as messages, MOCK_BID_POLICY, MOCK_SCORECARDS } from "@/lib/data/mocks/bids";
import { MOCK_BOOKING } from "@/lib/data/mocks/booking";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { CURRENCY } from "@/lib/loads/constants";
import { amountOf, bidsOn, isOpen } from "@/lib/mocks/bid-store";
import { confirmBooking } from "@/lib/mocks/booking";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { payOf } from "@/lib/mocks/load-board";
import { approversFor } from "@/lib/mocks/posting-store";
import { mockStore } from "@/lib/mocks/store";
import type { BidActor, MockBid, MockLoad } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

export const toShipper = (cents: number) => Math.round(cents / MOCK_BOOKING.offeredShare);
export const toCarrier = (cents: number) => Math.round(cents * MOCK_BOOKING.offeredShare);
const sideOf = (side: BidActor) => (side === "shipper" ? toShipper : (cents: number) => cents);

export const payRange = (load: MockLoad) => {
    const pay = payOf(load);
    return { minCents: Math.round(pay * MOCK_BID_POLICY.minShare), maxCents: Math.round(pay * MOCK_BID_POLICY.maxShare) };
};

const nameOf = (email: string) => [...mockStore().users.values()].find((user) => user.email === email)?.name ?? email;

const approves = (caller: MockCaller, load: MockLoad) => !caller.staff && caller.organisation === load.shipper && hasAnyRole(caller.user.roles, ["shipper.approver"]);

export const toBid = (bid: MockBid, load: MockLoad, caller: MockCaller, side: BidActor): BidDto => {
    const show = sideOf(side);
    const range = payRange(load);
    const counterable = turnOf(bid.state) === side && bid.history.length < BIDDING.maxRounds;
    const requester = side === "shipper" && bid.state === "PendingApproval" ? bid.requestedBy : null;
    return {
        id: bid.id,
        loadId: bid.loadId,
        carrier: { id: bid.carrier, name: MOCK_ORGANISATIONS[bid.carrier].name },
        amountCents: show(amountOf(bid)),
        currency: CURRENCY,
        round: bid.history.length,
        maxRounds: BIDDING.maxRounds,
        state: bid.state,
        expiresAt: bid.expiresAt,
        note: bid.note,
        version: bid.version,
        scorecard: side === "shipper" ? (MOCK_SCORECARDS[bid.carrier] ?? null) : null,
        history: bid.history.map((entry) => ({ ...entry, amountCents: show(entry.amountCents) })),
        approval: requester
            ? { requestId: bid.approvalId ?? "", requestedBy: nameOf(requester), approvers: approversFor(load.shipper, requester), deadline: bid.expiresAt, canDecide: approves(caller, load) && caller.user.email !== requester }
            : null,
        range: counterable ? { minCents: show(range.minCents), maxCents: show(range.maxCents) } : null,
        decidedBy: bid.decidedBy,
    };
};

export const bidResult = (bid: MockBid, load: MockLoad, caller: MockCaller, side: BidActor) =>
    ok(HTTP_STATUS.ok, { bid: toBid(bid, load, caller, side), loadStatus: load.status });

export const movedOn = (bid: MockBid, load: MockLoad, side: BidActor, path: string) => {
    const booked = load.status !== "Posted" && load.carrier ? load.carrier : null;
    const message = booked
        ? side === "shipper"
            ? fillTemplate(messages.booked, { carrier: MOCK_ORGANISATIONS[booked].name })
            : messages.gone
        : bid.state === "Expired"
          ? messages.expired
          : fillTemplate(messages.closed, { state: bid.state.toLowerCase(), name: bid.decidedBy ?? MOCK_ORGANISATIONS[bid.carrier].name });
    return fail(HTTP_STATUS.conflict, message, path);
};

export const staleBid = (bid: MockBid, path: string) =>
    fail(HTTP_STATUS.preconditionFailed, messages.changed, path, undefined, { changedBy: bid.decidedBy, changedAt: bid.history[bid.history.length - 1].at });

export const counterRefusal = (bid: MockBid, load: MockLoad, side: BidActor, amount: number, path: string) => {
    if (bid.history.length >= BIDDING.maxRounds) return fail(HTTP_STATUS.unprocessable, fillTemplate(messages.rounds, { max: String(BIDDING.maxRounds) }), path);
    const show = sideOf(side);
    const { minCents, maxCents } = payRange(load);
    if (amount >= show(minCents) && amount <= show(maxCents)) return null;
    return fail(HTTP_STATUS.unprocessable, fillTemplate(messages.range, { min: formatMoney(show(minCents), CURRENCY), max: formatMoney(show(maxCents), CURRENCY) }), path);
};

export const settle = (bid: MockBid, state: MockBid["state"], by: string | null, key?: string) =>
    Object.assign(bid, { state, version: bid.version + 1, decidedBy: by, keys: key ? [...bid.keys, key] : bid.keys });

export const offer = (bid: MockBid, actor: BidActor, carrierCents: number, note: string | undefined, caller: MockCaller, key: string) => {
    bid.history.push({ round: bid.history.length + 1, actor, amountCents: carrierCents, at: new Date().toISOString(), note: note || null });
    settle(bid, actor === "shipper" ? "Countered" : "Submitted", caller.user.name, key);
};

export const award = (bid: MockBid, load: MockLoad, caller: MockCaller, key: string) => {
    const pay = amountOf(bid);
    load.charges = [
        ...load.charges.filter(({ kind }) => kind !== "linehaul" && kind !== "fuel"),
        { party: "shipper", kind: "linehaul", amountCents: toShipper(pay), status: "agreed" },
        { party: "carrier", kind: "linehaul", amountCents: pay, status: "agreed" },
    ];
    confirmBooking(load, bid.carrier, caller, new Date().toISOString());
    settle(bid, "Accepted", caller.user.name, key);
    bidsOn(load.id)
        .filter((other) => other.id !== bid.id && isOpen(other))
        .forEach((other) => settle(other, "Expired", null));
};

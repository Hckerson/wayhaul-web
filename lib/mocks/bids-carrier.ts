import { nanoid } from "nanoid";
import { can } from "@/lib/auth/capabilities";
import { HTTP_STATUS } from "@/lib/constants";
import type { MyBidDto } from "@/lib/contract/schemas";
import { BIDDING } from "@/lib/bids/constants";
import { MOCK_BID_MESSAGES as messages } from "@/lib/data/mocks/bids";
import { CURRENCY } from "@/lib/loads/constants";
import { stopMoment } from "@/lib/loads/view";
import { bidsOn, bidStore, isOpen, latestBid } from "@/lib/mocks/bid-store";
import { award, bidResult, counterRefusal, movedOn, offer, payRange, settle, staleBid, toBid } from "@/lib/mocks/bid-views";
import { bookingBlocked } from "@/lib/mocks/booking";
import { FREIGHT_MESSAGES, loadMissing, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { boardCarrier, payOf } from "@/lib/mocks/load-board";
import { placeOf } from "@/lib/mocks/load-views";
import { heldFromCarrier } from "@/lib/mocks/tender-engine";
import type { MockBid } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { carrierBidResponseSchema, carrierBidSchema } from "@/lib/validations/bids";

const bidder = (caller: MockCaller, loadId: string) => {
    const carrier = can(caller.user.roles, "bookLoad") ? boardCarrier(caller) : null;
    const load = freightStore().loads.get(loadId);
    return carrier && load ? { carrier, load } : null;
};

export const viewMyBid = withCaller(({ path }, { loadId }, caller) => {
    const found = bidder(caller, loadId);
    const bid = found ? latestBid(found.load.id, found.carrier) : null;
    if (!found || (found.load.status !== "Posted" && !bid)) return loadMissing(path);
    const { load } = found;
    const view: MyBidDto = { bid: bid ? toBid(bid, load, caller, "carrier") : null, range: payRange(load), latestExpiry: load.stops[0].windowStart, postedPayCents: payOf(load), currency: CURRENCY };
    return ok(HTTP_STATUS.ok, view);
});

export const submitBid = withCaller(({ path, body }, { loadId }, caller) => {
    const found = bidder(caller, loadId);
    if (!found) return loadMissing(path);
    const input = carrierBidSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { carrier, load } = found;
    const { amountCents, expiresAt, note, idempotencyKey } = input.data;
    const repeat = bidsOn(load.id).find((bid) => bid.keys.includes(idempotencyKey));
    if (repeat) return ok(HTTP_STATUS.ok, toBid(repeat, load, caller, "carrier"));
    if (load.status !== "Posted" || heldFromCarrier(load, carrier)) return fail(HTTP_STATUS.conflict, messages.gone, path);
    if (bookingBlocked(carrier)) return fail(HTTP_STATUS.forbidden, messages.blocked, path);
    const current = latestBid(load.id, carrier);
    if (current && isOpen(current)) return fail(HTTP_STATUS.conflict, messages.open, path);

    const { minCents, maxCents } = payRange(load);
    if (amountCents < minCents || amountCents > maxCents) {
        return fail(HTTP_STATUS.unprocessable, fillTemplate(messages.range, { min: formatMoney(minCents, CURRENCY), max: formatMoney(maxCents, CURRENCY) }), path);
    }
    const now = new Date().getTime();
    const pickup = load.stops[0];
    const expiry = Date.parse(expiresAt);
    if (expiry < now + BIDDING.minExpiryMs || expiry > Date.parse(pickup.windowStart)) {
        return fail(HTTP_STATUS.unprocessable, fillTemplate(messages.expiry, { pickup: stopMoment(pickup.windowStart, placeOf(pickup.facility).timeZone) }), path);
    }

    const at = new Date(now).toISOString();
    const bid: MockBid = {
        id: `bid_${nanoid()}`,
        loadId: load.id,
        carrier,
        state: "Submitted",
        expiresAt: new Date(expiry).toISOString(),
        note: note || null,
        version: 1,
        history: [{ round: 1, actor: "carrier", amountCents, at, note: note || null }],
        requestedBy: null,
        approvalId: null,
        decidedBy: caller.user.name,
        reason: null,
        keys: [idempotencyKey],
    };
    bidStore().set(bid.id, bid);
    return ok(HTTP_STATUS.created, toBid(bid, load, caller, "carrier"));
});

export const respondToCounter = withCaller(({ path, body }, { bidId }, caller) => {
    const bid = bidStore().get(bidId);
    const found = bid ? bidder(caller, bid.loadId) : null;
    if (!bid || !found || bid.carrier !== found.carrier) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const input = carrierBidResponseSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { load } = found;
    const { action, amountCents, note, version, idempotencyKey } = input.data;
    if (bid.keys.includes(idempotencyKey)) return bidResult(bid, load, caller, "carrier");
    if (!isOpen(bid) || load.status !== "Posted") return movedOn(bid, load, "carrier", path);
    if (action !== "withdraw" && bid.state !== "Countered") return fail(HTTP_STATUS.conflict, messages.shipperTurn, path);
    if (version !== bid.version) return staleBid(bid, path);

    if (action === "withdraw") settle(bid, "Withdrawn", caller.user.name, idempotencyKey);
    else if (action === "counter" && amountCents !== undefined) {
        const refusal = counterRefusal(bid, load, "carrier", amountCents, path);
        if (refusal) return refusal;
        offer(bid, "carrier", amountCents, note, caller, idempotencyKey);
    } else if (action === "accept") award(bid, load, caller, idempotencyKey);
    return bidResult(bid, load, caller, "carrier");
});

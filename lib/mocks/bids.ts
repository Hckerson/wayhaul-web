import { can, ACTOR_ROLES } from "@/lib/auth/capabilities";
import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { BidListDto } from "@/lib/contract/schemas";
import { MOCK_BID_MESSAGES as messages } from "@/lib/data/mocks/bids";
import { MOCK_SPEND_LIMITS } from "@/lib/data/mocks/imports";
import { CURRENCY } from "@/lib/loads/constants";
import { amountOf, bidsOn, bidStore, isOpen } from "@/lib/mocks/bid-store";
import { award, bidResult, counterRefusal, movedOn, offer, settle, staleBid, toBid, toCarrier, toShipper } from "@/lib/mocks/bid-views";
import { FREIGHT_MESSAGES, loadMissing, visibleLoad, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { moneyOf, postedAt } from "@/lib/mocks/load-views";
import { approversFor } from "@/lib/mocks/posting-store";
import { fillTemplate } from "@/lib/utils/fill-template";
import { bidApprovalSchema, bidResponseSchema } from "@/lib/validations/bids";

const shipperBid = (caller: MockCaller, bidId: string) => {
    const bid = bidStore().get(bidId);
    const load = bid && caller.side === "shipper" ? visibleLoad(caller, bid.loadId) : null;
    return bid && load ? { bid, load } : null;
};

export const listBids = withCaller(({ path }, { loadId }, caller) => {
    const load = visibleLoad(caller, loadId);
    if (!load || caller.side === "carrier") return loadMissing(path);
    const limit = caller.staff ? null : (MOCK_SPEND_LIMITS[caller.user.email] ?? null);
    const view: BidListDto = {
        items: bidsOn(load.id)
            .filter((bid) => isOpen(bid) || bid.state === "Accepted")
            .map((bid) => toBid(bid, load, caller, "shipper")),
        targetCents: moneyOf(load.charges, "shipper").totalCents,
        currency: CURRENCY,
        postedAt: postedAt(load),
        limitCents: limit,
        approvers: limit === null ? [] : approversFor(load.shipper, caller.user.email),
        checkedAt: new Date().toISOString(),
    };
    return ok(HTTP_STATUS.ok, view);
});

export const respondToBid = withCaller(({ path, body }, { bidId }, caller) => {
    const found = shipperBid(caller, bidId);
    if (!found) return fail(HTTP_STATUS.notFound, messages.missing, path);
    if (!can(caller.user.roles, "respondToBids")) return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
    const input = bidResponseSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { bid, load } = found;
    const { action, amountCents, reason, version, idempotencyKey } = input.data;
    if (bid.keys.includes(idempotencyKey)) return bidResult(bid, load, caller, "shipper");
    if (!isOpen(bid) || load.status !== "Posted") return movedOn(bid, load, "shipper", path);
    if (action !== "decline" && bid.state !== "Submitted") return fail(HTTP_STATUS.conflict, bid.state === "PendingApproval" ? messages.pending : messages.turn, path);
    if (version !== bid.version) return staleBid(bid, path);

    if (action === "decline") {
        settle(bid, "Declined", caller.user.name, idempotencyKey);
        Object.assign(bid, { reason: reason || null, requestedBy: null });
    } else if (action === "counter" && amountCents !== undefined) {
        const refusal = counterRefusal(bid, load, "shipper", amountCents, path);
        if (refusal) return refusal;
        offer(bid, "shipper", toCarrier(amountCents), reason, caller, idempotencyKey);
    } else if (action === "accept") {
        const limit = MOCK_SPEND_LIMITS[caller.user.email] ?? null;
        if (limit !== null && toShipper(amountOf(bid)) > limit) {
            bid.requestedBy = caller.user.email;
            settle(bid, "PendingApproval", caller.user.name, idempotencyKey);
        } else award(bid, load, caller, idempotencyKey);
    }
    return bidResult(bid, load, caller, "shipper");
});

export const decideBidApproval = withCaller(({ path, body }, { bidId }, caller) => {
    const found = shipperBid(caller, bidId);
    if (!found) return fail(HTTP_STATUS.notFound, messages.missing, path);
    if (!hasAnyRole(caller.user.roles, ACTOR_ROLES.Approver)) return fail(HTTP_STATUS.forbidden, messages.approver, path);
    const input = bidApprovalSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { bid, load } = found;
    const { decision, reason, version, idempotencyKey } = input.data;
    if (bid.keys.includes(idempotencyKey)) return bidResult(bid, load, caller, "shipper");
    if (!isOpen(bid) || load.status !== "Posted") return movedOn(bid, load, "shipper", path);
    if (bid.state !== "PendingApproval") return fail(HTTP_STATUS.conflict, fillTemplate(messages.decided, { name: bid.decidedBy ?? "" }), path);
    if (bid.requestedBy === caller.user.email) return fail(HTTP_STATUS.forbidden, messages.requester, path);
    if (version !== bid.version) return staleBid(bid, path);

    if (decision === "approve") award(bid, load, caller, idempotencyKey);
    else {
        settle(bid, "Submitted", caller.user.name, idempotencyKey);
        Object.assign(bid, { reason: reason || null, requestedBy: null });
    }
    return bidResult(bid, load, caller, "shipper");
});

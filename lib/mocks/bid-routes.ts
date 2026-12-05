import { routes } from "@/lib/contract/routes";
import { decideBidApproval, listBids, respondToBid } from "@/lib/mocks/bids";
import { respondToCounter, submitBid, viewMyBid } from "@/lib/mocks/bids-carrier";
import type { MockHandler } from "@/lib/types";

export const BID_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.bidsList(":loadId")}`]: listBids,
    [`POST ${routes.bidsSubmit(":loadId")}`]: submitBid,
    [`GET ${routes.bidsMine(":loadId")}`]: viewMyBid,
    [`POST ${routes.bidsRespond(":bidId")}`]: respondToBid,
    [`POST ${routes.bidsDecideApproval(":bidId")}`]: decideBidApproval,
    [`POST ${routes.bidsCarrierRespond(":bidId")}`]: respondToCounter,
};

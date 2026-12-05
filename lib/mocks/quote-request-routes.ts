import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { claimQuoteRequest, declineQuoteRequest, priceQuoteRequest, quoteQueue, quoteRequest, releaseQuoteRequest } from "@/lib/mocks/quote-desk";
import { laneEvidence } from "@/lib/mocks/quote-evidence";
import { draftQuoteRequests, requestCustomQuote, withdrawQuoteRequest } from "@/lib/mocks/quote-requests";
import type { MockHandler } from "@/lib/types";

const DRAFT = ":draftId";
const REQUEST = ":requestId";

export const QUOTE_REQUEST_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.loadDraftsQuoteRequests(DRAFT)}`]: draftQuoteRequests,
    [`POST ${routes.loadDraftsRequestCustomQuote(DRAFT)}`]: requestCustomQuote,
    [`POST ${routes.loadDraftsWithdrawQuoteRequest(DRAFT, REQUEST)}`]: withdrawQuoteRequest,
    [`GET ${pathOf(routes.quoteDeskQueue())}`]: quoteQueue,
    [`GET ${routes.quoteDeskFindOne(REQUEST)}`]: quoteRequest,
    [`GET ${routes.quoteDeskEvidence(REQUEST)}`]: laneEvidence,
    [`POST ${routes.quoteDeskClaim(REQUEST)}`]: claimQuoteRequest,
    [`POST ${routes.quoteDeskRelease(REQUEST)}`]: releaseQuoteRequest,
    [`POST ${routes.quoteDeskPrice(REQUEST)}`]: priceQuoteRequest,
    [`POST ${routes.quoteDeskDecline(REQUEST)}`]: declineQuoteRequest,
};

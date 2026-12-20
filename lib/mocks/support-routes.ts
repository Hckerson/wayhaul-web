import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { claimNextTicket, ticketQueue } from "@/lib/mocks/support-queue";
import { linkRequester, requesterContext } from "@/lib/mocks/support-requester";
import { addTicketNote, claimTicket, findTicket, handOffTicket, releaseTicket, setTicketStatus } from "@/lib/mocks/support-tickets";
import { endViewAs, startViewAs, viewAsState } from "@/lib/mocks/support-view-as";
import type { MockHandler } from "@/lib/types";

const REFERENCE = ":reference";

export const SUPPORT_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.supportQueue())}`]: ticketQueue,
    [`POST ${routes.supportClaimNext()}`]: claimNextTicket,
    [`GET ${routes.supportTicket(REFERENCE)}`]: findTicket,
    [`POST ${routes.supportClaim(REFERENCE)}`]: claimTicket,
    [`POST ${routes.supportRelease(REFERENCE)}`]: releaseTicket,
    [`POST ${routes.supportHandOff(REFERENCE)}`]: handOffTicket,
    [`POST ${routes.supportSetStatus(REFERENCE)}`]: setTicketStatus,
    [`POST ${routes.supportAddNote(REFERENCE)}`]: addTicketNote,
    [`GET ${routes.supportRequester(REFERENCE)}`]: requesterContext,
    [`POST ${routes.supportLinkRequester(REFERENCE)}`]: linkRequester,
    [`POST ${routes.supportStartViewAs(REFERENCE)}`]: startViewAs,
    [`GET ${routes.supportViewAs()}`]: viewAsState,
    [`POST ${routes.supportEndViewAs()}`]: endViewAs,
};

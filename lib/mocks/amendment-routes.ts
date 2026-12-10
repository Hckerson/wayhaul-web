import { routes } from "@/lib/contract/routes";
import { acceptAmendment, declineAmendment, findAmendment, listAmendments, withdrawAmendment } from "@/lib/mocks/amendments";
import type { MockHandler } from "@/lib/types";

const LOAD = ":loadId";
const AMENDMENT = ":amendmentId";

export const AMENDMENT_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.loadsAmendments(LOAD)}`]: listAmendments,
    [`GET ${routes.loadsAmendment(LOAD, AMENDMENT)}`]: findAmendment,
    [`POST ${routes.loadsAcceptAmendment(LOAD, AMENDMENT)}`]: acceptAmendment,
    [`POST ${routes.loadsDeclineAmendment(LOAD, AMENDMENT)}`]: declineAmendment,
    [`POST ${routes.loadsWithdrawAmendment(LOAD, AMENDMENT)}`]: withdrawAmendment,
};

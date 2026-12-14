import { routes } from "@/lib/contract/routes";
import { actOnException, claimException, claimNextException, exceptionQueue, findException, handOffException, releaseException, resolveException } from "@/lib/mocks/exceptions";
import { pathOf } from "@/lib/mocks/match-route";
import type { MockHandler } from "@/lib/types";

const EXCEPTION = ":exceptionId";

export const EXCEPTION_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.exceptionsQueue())}`]: exceptionQueue,
    [`POST ${routes.exceptionsClaimNext()}`]: claimNextException,
    [`GET ${routes.exceptionsFindOne(EXCEPTION)}`]: findException,
    [`POST ${routes.exceptionsClaim(EXCEPTION)}`]: claimException,
    [`POST ${routes.exceptionsRelease(EXCEPTION)}`]: releaseException,
    [`POST ${routes.exceptionsHandOff(EXCEPTION)}`]: handOffException,
    [`POST ${routes.exceptionsAct(EXCEPTION)}`]: actOnException,
    [`POST ${routes.exceptionsResolve(EXCEPTION)}`]: resolveException,
};

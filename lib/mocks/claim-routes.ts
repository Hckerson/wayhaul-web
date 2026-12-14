import { routes } from "@/lib/contract/routes";
import { addClaimEvidence, decideClaim, resolveClaim, respondToClaim } from "@/lib/mocks/claim-actions";
import { claimEligibility, createClaim, listClaims, viewClaim } from "@/lib/mocks/claims";
import { pathOf } from "@/lib/mocks/match-route";
import type { MockHandler } from "@/lib/types";

export const CLAIM_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.claimsList())}`]: listClaims,
    [`POST ${routes.claimsCreate()}`]: createClaim,
    [`GET ${routes.claimsEligibility(":loadId")}`]: claimEligibility,
    [`GET ${routes.claimsFindOne(":claimId")}`]: viewClaim,
    [`POST ${routes.claimsRespond(":claimId")}`]: respondToClaim,
    [`POST ${routes.claimsAddEvidence(":claimId")}`]: addClaimEvidence,
    [`POST ${routes.claimsResolve(":claimId")}`]: resolveClaim,
    [`POST ${routes.claimsDecide(":claimId")}`]: decideClaim,
};

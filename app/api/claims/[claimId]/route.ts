import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/claims/[claimId]">>(async (_request, route) => {
    const claimId = await paramOf(route, "claimId");
    return claimId && routes.claimsFindOne(claimId);
});

import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/settlements/[settlementId]">>(async (_request, route) => {
    const settlementId = await paramOf(route, "settlementId");
    return settlementId ? routes.settlementsFindOne(settlementId) : null;
});

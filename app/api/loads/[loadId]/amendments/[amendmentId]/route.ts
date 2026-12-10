import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/loads/[loadId]/amendments/[amendmentId]">>(async (_request, route) => {
    const [loadId, amendmentId] = await Promise.all([paramOf(route, "loadId"), paramOf(route, "amendmentId")]);
    return loadId && amendmentId && routes.loadsAmendment(loadId, amendmentId);
});

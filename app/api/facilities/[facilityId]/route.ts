import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/facilities/[facilityId]">>(async (_request, route) => {
    const facilityId = await paramOf(route, "facilityId");
    return facilityId && routes.facilitiesFindOne(facilityId);
});

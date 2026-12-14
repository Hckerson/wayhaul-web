import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/compliance/carriers/[carrierId]/vetting">>(async (_request, route) => {
    const carrierId = await paramOf(route, "carrierId");
    return carrierId && routes.complianceVetting(carrierId);
});

import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/support/tickets/[reference]">>(async (_request, route) => {
    const reference = await paramOf(route, "reference");
    return reference && routes.supportTicket(reference);
});

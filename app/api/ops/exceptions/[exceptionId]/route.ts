import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/ops/exceptions/[exceptionId]">>(async (_request, route) => {
    const exceptionId = await paramOf(route, "exceptionId");
    return exceptionId && routes.exceptionsFindOne(exceptionId);
});

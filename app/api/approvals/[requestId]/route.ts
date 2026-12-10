import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/approvals/[requestId]">>(async (_request, route) => {
    const requestId = await paramOf(route, "requestId");
    return requestId && routes.approvalsFindOne(requestId);
});

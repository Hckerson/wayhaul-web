import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/ops/quote-requests/[requestId]/evidence">>(async (_request, route) => {
    const requestId = await paramOf(route, "requestId");
    return requestId && routes.quoteDeskEvidence(requestId);
});

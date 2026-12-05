import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/threads/[threadId]">>(async (_request, route) => {
    const threadId = await paramOf(route, "threadId");
    return threadId && routes.messagingThread(threadId);
});

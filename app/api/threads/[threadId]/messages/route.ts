import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead, validSearch } from "@/lib/utils/relay-read";
import { messageQuerySchema } from "@/lib/validations/messaging";

export const GET = relayRead<RouteContext<"/api/threads/[threadId]/messages">>(async (request, route) => {
    const threadId = await paramOf(route, "threadId");
    const search = validSearch(request, messageQuerySchema);
    return threadId && search !== null ? `${routes.messagingMessages(threadId)}${search}` : null;
});

import { routes } from "@/lib/contract/routes";
import { paramOf, relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead<RouteContext<"/api/thread-attachments/[attachmentId]/download">>(async (_request, route) => {
    const attachmentId = await paramOf(route, "attachmentId");
    return attachmentId && routes.messagingDownloadAttachment(attachmentId);
});

import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { completeAttachment, downloadAttachment, requestAttachment } from "@/lib/mocks/messaging-attachments";
import { findThread, listMessages, listThreads, loadThread, markThreadRead, sendMessage } from "@/lib/mocks/messaging";
import type { MockHandler } from "@/lib/types";

const THREAD = ":threadId";
const ATTACHMENT = ":attachmentId";

export const MESSAGING_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.messagingThreads())}`]: listThreads,
    [`GET ${routes.messagingThread(THREAD)}`]: findThread,
    [`GET ${pathOf(routes.messagingMessages(THREAD))}`]: listMessages,
    [`POST ${routes.messagingSend(THREAD)}`]: sendMessage,
    [`POST ${routes.messagingMarkRead(THREAD)}`]: markThreadRead,
    [`POST ${routes.messagingRequestAttachment(THREAD)}`]: requestAttachment,
    [`POST ${routes.messagingCompleteAttachment(ATTACHMENT)}`]: completeAttachment,
    [`GET ${routes.messagingDownloadAttachment(ATTACHMENT)}`]: downloadAttachment,
    [`GET ${routes.messagingLoadThread(":loadId")}`]: loadThread,
};

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { completeThreadAttachment } from "@/lib/actions/complete-thread-attachment";
import { markThreadRead } from "@/lib/actions/mark-thread-read";
import { requestThreadAttachment } from "@/lib/actions/request-thread-attachment";
import { sendMessage } from "@/lib/actions/send-message";
import { local, storage } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { MessageDto, MessagePageDto, SendMessageDto } from "@/lib/contract/schemas";
import { MESSAGING } from "@/lib/messaging/constants";
import type { ThreadListParams } from "@/lib/types";
import { ActionError, invalidInput, READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { notificationKeys } from "@/lib/hooks/use-notifications";
import { DOCUMENT_CONTENT_TYPES } from "@/lib/loads/constants";
import { downloadLinkEnvelopeSchema } from "@/lib/validations/freight";
import { messagePageEnvelopeSchema, threadEnvelopeSchema, threadPageEnvelopeSchema } from "@/lib/validations/messaging";

export const messageKeys = {
    all: ["messages"] as const,
    lists: () => ["messages", "threads"] as const,
    threads: (params: ThreadListParams) => ["messages", "threads", params] as const,
    thread: (threadId: string) => ["messages", "thread", threadId] as const,
    list: (threadId: string) => ["messages", "list", threadId] as const,
    loadThread: (loadId: string) => ["messages", "load", loadId] as const,
};

export const useThreads = (params: ThreadListParams) =>
    useInfiniteQuery({
        queryKey: messageKeys.threads(params),
        queryFn: async ({ pageParam, signal }) => threadPageEnvelopeSchema.parse(await local.get(apiRoutes.threads({ ...params, cursor: pageParam || undefined }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        placeholderData: keepPreviousData,
        refetchInterval: MESSAGING.indexPollMs,
        ...READ_RETRY,
    });

export const useThread = (threadId: string) =>
    useQuery({
        queryKey: messageKeys.thread(threadId),
        queryFn: async ({ signal }) => threadEnvelopeSchema.parse(await local.get(apiRoutes.thread(threadId), { signal })).data,
        refetchInterval: MESSAGING.indexPollMs,
        ...READ_RETRY,
    });

export const useLoadThread = (loadId: string) =>
    useQuery({
        queryKey: messageKeys.loadThread(loadId),
        queryFn: async ({ signal }) => threadEnvelopeSchema.parse(await local.get(apiRoutes.loadThread(loadId), { signal })).data,
        ...READ_RETRY,
    });

export const useMessages = (threadId: string) =>
    useInfiniteQuery({
        queryKey: messageKeys.list(threadId),
        queryFn: async ({ pageParam, signal }) => messagePageEnvelopeSchema.parse(await local.get(apiRoutes.threadMessages(threadId, { before: pageParam || undefined }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.before ?? undefined,
        refetchInterval: MESSAGING.threadPollMs,
        ...READ_RETRY,
    });

const appended = (data: InfiniteData<MessagePageDto, string> | undefined, message: MessageDto) => {
    if (!data || data.pages.some((page) => page.items.some((item) => item.id === message.id))) return data;
    const [newest, ...older] = data.pages;
    return { ...data, pages: [{ ...newest, items: [...newest.items, message] }, ...older] };
};

export const useSendMessage = (threadId: string) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (input: SendMessageDto) => unwrap(await sendMessage(threadId, input)),
        onSuccess: (message) => {
            client.setQueryData<InfiniteData<MessagePageDto, string>>(messageKeys.list(threadId), (data) => appended(data, message));
            void client.invalidateQueries({ queryKey: messageKeys.lists() });
        },
    });
};

export const useMarkRead = (threadId: string) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (messageId: string) => unwrap(await markThreadRead(threadId, { messageId })),
        onSuccess: (thread) => {
            client.setQueryData(messageKeys.thread(threadId), thread);
            void client.invalidateQueries({ queryKey: messageKeys.lists() });
            void client.invalidateQueries({ queryKey: notificationKeys.all });
        },
    });
};

export const useAttachmentUpload = (threadId: string) =>
    useMutation({
        mutationFn: async (file: File) => {
            const contentType = DOCUMENT_CONTENT_TYPES.find((type) => type === file.type);
            if (!contentType) throw new ActionError(invalidInput());
            const ticket = unwrap(await requestThreadAttachment(threadId, { fileName: file.name, contentType, sizeBytes: file.size }));
            await storage.put(ticket.uploadUrl, file);
            return unwrap(await completeThreadAttachment(ticket.attachment.id));
        },
    });

export const useAttachmentDownload = () =>
    useMutation({
        mutationFn: async (attachmentId: string) => downloadLinkEnvelopeSchema.parse(await local.get(apiRoutes.attachmentDownload(attachmentId))).data,
    });

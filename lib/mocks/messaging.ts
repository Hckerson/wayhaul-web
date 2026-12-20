import { nanoid } from "nanoid";
import { HTTP_STATUS } from "@/lib/constants";
import type { MessageAttachmentDto } from "@/lib/contract/schemas";
import { MOCK_MESSAGING } from "@/lib/data/mocks/messaging";
import { MESSAGING } from "@/lib/messaging/constants";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { accessOf, ensureThread, messagingStore, participantsOf, readKey } from "@/lib/mocks/messaging-store";
import { attachmentDto, threadMessages, toMessage, toThread } from "@/lib/mocks/messaging-views";
import { ticketReplied } from "@/lib/mocks/support-store";
import type { MockMessage, MockThread } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";
import { markReadSchema, messageQuerySchema, sendMessageSchema, threadQuerySchema } from "@/lib/validations/messaging";

const { messages: copy } = MOCK_MESSAGING;
const SENDABLE: readonly MessageAttachmentDto["scanStatus"][] = ["pending", "clean"];
const missing = (path: string) => fail(HTTP_STATUS.notFound, copy.missing, path);

const opened = (caller: MockCaller, threadId: string) => {
    const thread = messagingStore().threads.get(threadId);
    const access = thread ? accessOf(caller, thread) : null;
    return thread && access ? { thread, access } : null;
};

export const listThreads = withCaller(({ path }, _params, caller) => {
    const query = threadQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { unread, kind, q, cursor, limit = MESSAGING.pageSize } = query.data;
    const views = [...messagingStore().threads.values()].flatMap((thread) => {
        const access = accessOf(caller, thread);
        return access && threadMessages(thread.id, caller).length > 0 ? [toThread(thread, caller, access)] : [];
    });
    const shown = views
        .filter((view) => (unread !== "true" || view.unreadCount > 0) && (!kind || view.kind === kind) && (!q || view.reference.startsWith(q.toUpperCase())))
        .sort((first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt));
    const start = Number(cursor ?? 0);
    return ok(HTTP_STATUS.ok, { items: shown.slice(start, start + limit), nextCursor: start + limit < shown.length ? String(start + limit) : null, total: shown.length });
});

export const findThread = withCaller(({ path }, { threadId }, caller) => {
    const found = opened(caller, threadId);
    return found ? ok(HTTP_STATUS.ok, toThread(found.thread, caller, found.access)) : missing(path);
});

export const loadThread = withCaller(({ path }, { loadId }, caller) => {
    const access = accessOf(caller, { kind: "load", reference: loadId });
    if (!access) return fail(HTTP_STATUS.notFound, FREIGHT_MESSAGES.loadMissing, path);
    return ok(HTTP_STATUS.ok, toThread(ensureThread("load", loadId), caller, access));
});

export const listMessages = withCaller(({ path }, { threadId }, caller) => {
    const found = opened(caller, threadId);
    if (!found) return missing(path);
    const query = messageQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { before, limit = MESSAGING.pageSize } = query.data;
    const all = threadMessages(threadId, caller);
    const end = before ? Math.max(0, all.findIndex((message) => message.id === before)) : all.length;
    const page = all.slice(Math.max(0, end - limit), end);
    const now = new Date().getTime();
    return ok(HTTP_STATUS.ok, { items: page.map((message) => toMessage(message, caller, found.thread, now)), before: end - limit > 0 ? (page[0]?.id ?? null) : null });
});

const notify = (thread: MockThread, author: string, now: number) =>
    participantsOf(thread)
        .filter((user) => user.id !== author)
        .forEach((user) => {
            const id = `ntf_${thread.id}_${user.id}_${now}`;
            freightStore().notifications.set(id, {
                id,
                userId: user.id,
                event: "messageReceived",
                loadId: thread.kind === "load" ? thread.reference : null,
                exportId: null,
                threadId: thread.id,
                createdAt: new Date(now).toISOString(),
                readAt: null,
            });
        });

export const sendMessage = withCaller(({ path, body }, { threadId }, caller) => {
    const found = opened(caller, threadId);
    if (!found) return missing(path);
    if (found.access.closedReason) return fail(HTTP_STATUS.forbidden, copy.closed, path);
    const input = sendMessageSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, copy.empty, path);
    const store = messagingStore();
    const now = new Date().getTime();
    const repeated = threadMessages(threadId, caller).find((message) => message.clientId === input.data.clientId && message.authorId === caller.user.id);
    if (repeated) return ok(HTTP_STATUS.ok, toMessage(repeated, caller, found.thread, now));
    if (input.data.body.toLowerCase().includes(MOCK_MESSAGING.flakyWord) && !store.flaky.has(input.data.clientId)) {
        store.flaky.add(input.data.clientId);
        return fail(HTTP_STATUS.serviceUnavailable, copy.unavailable, path);
    }
    const ready = input.data.attachmentIds.every((id) => {
        const attachment = store.attachments.get(id);
        return attachment?.threadId === threadId && attachment.uploadedBy === caller.user.id && SENDABLE.includes(attachmentDto(attachment, now).scanStatus);
    });
    if (!ready) return fail(HTTP_STATUS.unprocessable, copy.attachment, path);

    const message: MockMessage = { id: `msg_${nanoid()}`, clientId: input.data.clientId, threadId, authorId: caller.user.id, body: input.data.body, attachmentIds: input.data.attachmentIds, sentAt: now };
    store.messages.set(message.id, message);
    store.reads.set(readKey(threadId, caller.user.id), now);
    notify(found.thread, caller.user.id, now);
    if (found.thread.kind === "ticket" && caller.staff) ticketReplied(found.thread.reference, caller);
    return ok(HTTP_STATUS.created, toMessage(message, caller, found.thread, now));
});

export const markThreadRead = withCaller(({ path, body }, { threadId }, caller) => {
    const found = opened(caller, threadId);
    if (!found) return missing(path);
    const input = markReadSchema.safeParse(body);
    const message = input.success ? messagingStore().messages.get(input.data.messageId) : undefined;
    if (!message || message.threadId !== threadId) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { reads } = messagingStore();
    const key = readKey(threadId, caller.user.id);
    reads.set(key, Math.max(reads.get(key) ?? 0, message.sentAt));
    return ok(HTTP_STATUS.ok, toThread(found.thread, caller, found.access));
});

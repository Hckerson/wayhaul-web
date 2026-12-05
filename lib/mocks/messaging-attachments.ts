import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_MESSAGING } from "@/lib/data/mocks/messaging";
import { SIGNATURES } from "@/lib/mocks/documents";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { accessOf, messagingStore } from "@/lib/mocks/messaging-store";
import { attachmentDto } from "@/lib/mocks/messaging-views";
import type { MockAttachment } from "@/lib/types";
import { attachmentRequestSchema } from "@/lib/validations/messaging";

const { messages: copy } = MOCK_MESSAGING;

export const requestAttachment = withCaller(({ path, body }, { threadId }, caller) => {
    const store = messagingStore();
    const thread = store.threads.get(threadId);
    const access = thread ? accessOf(caller, thread) : null;
    if (!thread || !access) return fail(HTTP_STATUS.notFound, copy.missing, path);
    if (access.closedReason) return fail(HTTP_STATUS.forbidden, copy.closed, path);
    const input = attachmentRequestSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);

    const attachment: MockAttachment = { id: `att_${nanoid()}`, ...input.data, scanStatus: "awaitingUpload", threadId, uploadedBy: caller.user.id, cleanAt: null };
    store.attachments.set(attachment.id, attachment);
    return ok(HTTP_STATUS.created, { attachment: attachmentDto(attachment, new Date().getTime()), uploadUrl: `${MOCK_MESSAGING.storagePath}/${attachment.id}` });
});

export const completeAttachment = withCaller(({ path }, { attachmentId }, caller) => {
    const store = messagingStore();
    const attachment = store.attachments.get(attachmentId);
    if (!attachment || attachment.uploadedBy !== caller.user.id || attachment.scanStatus !== "awaitingUpload") return fail(HTTP_STATUS.notFound, copy.attachment, path);
    const stored = store.blobs.get(attachmentId);
    if (!stored) return fail(HTTP_STATUS.conflict, copy.notUploaded, path);
    if (stored.length !== attachment.sizeBytes || !SIGNATURES[attachment.contentType].every((byte, index) => stored[index] === byte)) {
        attachment.scanStatus = "rejected";
        return fail(HTTP_STATUS.unprocessable, copy.mismatch, path);
    }
    const now = new Date().getTime();
    Object.assign(attachment, { scanStatus: "pending", cleanAt: now + MOCK_MESSAGING.scanSeconds * TIME_MS.second } satisfies Partial<MockAttachment>);
    return ok(HTTP_STATUS.ok, attachmentDto(attachment, now));
});

export const downloadAttachment = withCaller(({ path }, { attachmentId }, caller) => {
    const store = messagingStore();
    const attachment = store.attachments.get(attachmentId);
    const thread = attachment ? store.threads.get(attachment.threadId) : undefined;
    if (!attachment || !thread || !accessOf(caller, thread)) return fail(HTTP_STATUS.notFound, copy.attachment, path);
    const now = new Date().getTime();
    if (attachmentDto(attachment, now).scanStatus !== "clean") return fail(HTTP_STATUS.conflict, copy.notReady, path);
    return ok(HTTP_STATUS.ok, { url: `${MOCK_MESSAGING.storagePath}/${attachment.id}`, expiresAt: new Date(now + MOCK_MESSAGING.linkMinutes * TIME_MS.minute).toISOString() });
});

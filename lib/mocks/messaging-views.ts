import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import type { MessageAttachmentDto, MessageDto, ThreadDto } from "@/lib/contract/schemas";
import { MOCK_MESSAGING } from "@/lib/data/mocks/messaging";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { MESSAGING } from "@/lib/messaging/constants";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { messagingStore, participantsOf, readKey, type Access } from "@/lib/mocks/messaging-store";
import { mockStore } from "@/lib/mocks/store";
import type { MockAttachment, MockMessage, MockThread, MockUser } from "@/lib/types";

const roleOf = (user: MockUser | undefined): MessageDto["authorRole"] => {
    if (!user || hasAnyRole(user.roles, ROLE_GROUPS.internal)) return "haulr";
    if (hasAnyRole(user.roles, ROLE_GROUPS.driver)) return "driver";
    return hasAnyRole(user.roles, ROLE_GROUPS.carrier) ? "carrier" : "shipper";
};

const userById = (userId: string) => [...mockStore().users.values()].find((user) => user.id === userId);

const settle = (attachment: MockAttachment, now: number) => {
    if (attachment.scanStatus === "pending" && attachment.cleanAt !== null && attachment.cleanAt <= now) attachment.scanStatus = "clean";
    return attachment;
};

export const attachmentDto = (attachment: MockAttachment, now: number): MessageAttachmentDto => {
    const { id, fileName, contentType, sizeBytes, scanStatus } = settle(attachment, now);
    return { id, fileName, contentType, sizeBytes, scanStatus };
};

export const threadMessages = (threadId: string, caller?: MockCaller) =>
    [...messagingStore().messages.values()].filter((message) => message.threadId === threadId && (!message.internal || caller?.staff === true)).sort((first, second) => first.sentAt - second.sentAt);

export const toMessage = (message: MockMessage, caller: MockCaller, thread: MockThread, now: number): MessageDto => {
    const author = userById(message.authorId);
    const organisation = author ? mockStore().memberships.get(author.email) : undefined;
    const mine = message.authorId === caller.user.id;
    const { reads, attachments } = messagingStore();
    const seenBy = mine ? participantsOf(thread).filter((user) => user.id !== caller.user.id && (reads.get(readKey(thread.id, user.id)) ?? 0) >= message.sentAt).map((user) => user.name) : [];
    return {
        id: message.id,
        clientId: message.clientId,
        threadId: message.threadId,
        authorName: author?.name ?? MOCK_MESSAGING.haulr,
        authorRole: roleOf(author),
        authorOrganisation: organisation ? MOCK_ORGANISATIONS[organisation].name : MOCK_MESSAGING.haulr,
        mine,
        body: message.body,
        attachments: message.attachmentIds.flatMap((id) => {
            const attachment = attachments.get(id);
            return attachment ? [attachmentDto(attachment, now)] : [];
        }),
        sentAt: new Date(message.sentAt).toISOString(),
        seenBy,
        internal: message.internal ?? false,
    };
};

export const toThread = (thread: MockThread, caller: MockCaller, access: Access): ThreadDto => {
    const messages = threadMessages(thread.id, caller);
    const latest = messages.at(-1);
    const read = messagingStore().reads.get(readKey(thread.id, caller.user.id)) ?? 0;
    const author = latest ? userById(latest.authorId) : undefined;
    return {
        id: thread.id,
        kind: thread.kind,
        reference: thread.reference,
        subject: access.subject,
        participants: access.participants,
        unreadCount: messages.filter((message) => message.authorId !== caller.user.id && message.sentAt > read).length,
        latest: latest
            ? { authorName: author?.name ?? MOCK_MESSAGING.haulr, preview: latest.body.slice(0, MESSAGING.previewMax), sentAt: new Date(latest.sentAt).toISOString(), attachments: latest.attachmentIds.length }
            : null,
        closedReason: access.closedReason,
        updatedAt: new Date(latest?.sentAt ?? thread.createdAt).toISOString(),
    };
};

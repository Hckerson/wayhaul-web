import type { z } from "zod";
import type { routes } from "@/lib/contract/routes";
import type { MessageAttachmentDto, MessageDto, ThreadDto } from "@/lib/contract/schemas";
import type { storedDraftsSchema } from "@/lib/validations/messaging";

export type ThreadKind = ThreadDto["kind"];

export type ThreadListParams = NonNullable<Parameters<typeof routes.messagingThreads>[0]>;

export type AuthorRole = MessageDto["authorRole"];

export interface ThreadFilters {
    unread: boolean;
    kind: ThreadKind | null;
    q: string;
}

export type StoredDrafts = z.infer<typeof storedDraftsSchema>;

export type ThreadDraft = StoredDrafts[string];

export type OutboxItem = ThreadDraft["unsent"][number];

export interface MockThread {
    id: string;
    kind: ThreadKind;
    reference: string;
    createdAt: number;
}

export interface MockMessage {
    id: string;
    clientId: string;
    threadId: string;
    authorId: string;
    body: string;
    attachmentIds: readonly string[];
    sentAt: number;
    internal?: boolean;
}

export interface MockAttachment extends MessageAttachmentDto {
    threadId: string;
    uploadedBy: string;
    cleanAt: number | null;
}

export interface MockThreadSeed {
    kind: ThreadKind;
    reference: string;
    messages: readonly { author: string; minutesAgo: number; body: string }[];
    read: Partial<Record<string, number>>;
}

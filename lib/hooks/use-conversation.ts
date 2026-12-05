import { nanoid } from "nanoid";
import { useSyncExternalStore } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { useSession } from "@/components/providers/session-provider";
import type { MessageAttachmentDto } from "@/lib/contract/schemas";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { useMessages, useSendMessage } from "@/lib/hooks/use-messages";
import { useOnline } from "@/lib/hooks/use-online";
import { draftStore, EMPTY_DRAFT } from "@/lib/messaging/draft-store";
import { pendingOnly } from "@/lib/messaging/view";
import type { OutboxItem, ThreadDraft } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";

const { conversation: copy } = MESSAGING_COPY;

export function useConversation(threadId: string) {
    const userId = useSession()?.id ?? "";
    const drafts = useSyncExternalStore(draftStore.subscribe, () => draftStore.snapshot(userId), draftStore.server);
    const draft = drafts[threadId] ?? EMPTY_DRAFT;
    const messages = useMessages(threadId);
    const send = useSendMessage(threadId);
    const online = useOnline();
    const announce = useAnnounce();
    const items = [...(messages.data?.pages ?? [])].reverse().flatMap((page) => page.items);
    const outbox = pendingOnly(items, draft.unsent);

    const update = (change: (current: ThreadDraft) => ThreadDraft) => draftStore.update(userId, threadId, change);
    const patch = (clientId: string, next: Partial<OutboxItem>) =>
        update((current) => ({ ...current, unsent: current.unsent.map((item) => (item.clientId === clientId ? { ...item, ...next } : item)) }));
    const discard = (clientId: string) => update((current) => ({ ...current, unsent: current.unsent.filter((item) => item.clientId !== clientId) }));

    const deliver = (item: OutboxItem) => {
        patch(item.clientId, { state: "sending", reason: null });
        void send
            .mutateAsync({ clientId: item.clientId, body: item.body, attachmentIds: item.attachments.map((attachment) => attachment.id) })
            .then(() => {
                discard(item.clientId);
                announce({ message: copy.sentAnnounce });
            })
            .catch((error: unknown) => {
                const failure = failureFrom(error);
                const offline = !navigator.onLine || failure?.errorClass === "offline";
                patch(item.clientId, { state: "failed", reason: offline || !failure ? copy.offlineReason : errorMessage(failure) });
                announce({ message: copy.failedAnnounce });
            });
    };

    const submit = (body: string, attachments: readonly MessageAttachmentDto[]) => {
        const item: OutboxItem = { clientId: nanoid(), body, attachments: [...attachments], state: online ? "sending" : "failed", reason: online ? null : copy.offlineReason };
        update((current) => ({ text: "", unsent: [...current.unsent, item] }));
        if (online) deliver(item);
        else announce({ message: copy.failedAnnounce });
    };

    const waiting = outbox.filter((item) => item.state === "failed");

    return {
        messages,
        items,
        outbox,
        waiting,
        online,
        text: draft.text,
        setText: (text: string) => update((current) => ({ ...current, text })),
        submit,
        retry: deliver,
        discard,
        sendWaiting: () => waiting.forEach(deliver),
    };
}

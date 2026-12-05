"use client";
import clsx from "clsx";
import { useCallback } from "react";
import ConversationLog from "@/components/common/conversation-log";
import MessageComposer from "@/components/common/message-composer";
import SectionFailure from "@/components/common/section-failure";
import Button from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { useConversation } from "@/lib/hooks/use-conversation";
import { useMarkRead, useThread } from "@/lib/hooks/use-messages";
import { visibleTo } from "@/lib/messaging/view";
import { failureFrom } from "@/lib/utils/action-result";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    threadId: string;
    showHeader?: boolean;
    className?: string;
}

const { conversation: copy, threads } = MESSAGING_COPY;

export default function Conversation({ threadId, showHeader = true, className }: Props) {
    const thread = useThread(threadId);
    const convo = useConversation(threadId);
    const markRead = useMarkRead(threadId);
    const unread = thread.data?.unreadCount ?? 0;
    const { mutate: mark, isPending: marking } = markRead;
    const seen = useCallback((messageId: string) => (unread > 0 && !marking ? mark(messageId) : undefined), [unread, marking, mark]);
    const gone = failureFrom(thread.error)?.errorClass === "not-found";

    if (gone) return <p className="text-text-secondary p-4 text-sm">{threads.gone}</p>;
    if (thread.isError) return <SectionFailure label={MESSAGING_COPY.load.label} failure={failureFrom(thread.error)} onRetry={() => void thread.refetch()} />;
    if (!thread.data) return <Skeleton lines={5} className="p-4" />;

    const view = thread.data;
    const audience = visibleTo(view);

    return (
        <section aria-label={view.subject} className={clsx("flex min-h-0 flex-col", className)}>
            {showHeader ? (
                <header className="border-border flex flex-col gap-0.5 border-b pb-3">
                    <h2 className="text-text text-base font-medium">{view.subject}</h2>
                    <p className="text-text-muted text-xs">{audience}</p>
                </header>
            ) : null}
            {convo.messages.isError && convo.items.length > 0 ? (
                <p role="status" className="text-text-secondary flex flex-wrap items-center gap-2 pt-2 text-xs">
                    {copy.failed}
                    <Button tone="link" size="inline" onPress={() => void convo.messages.refetch()}>
                        {copy.retry}
                    </Button>
                </p>
            ) : null}
            {convo.messages.isPending ? (
                <Skeleton lines={6} className="py-3" />
            ) : (
                <ConversationLog
                    label={view.subject}
                    items={convo.items}
                    outbox={convo.outbox}
                    empty={view.kind === "ticket" ? copy.emptyTicket : copy.emptyLoad}
                    hasEarlier={convo.messages.hasNextPage}
                    loadingEarlier={convo.messages.isFetchingNextPage}
                    onEarlier={() => void convo.messages.fetchNextPage()}
                    onRetry={convo.retry}
                    onDiscard={convo.discard}
                    onSeen={seen}
                />
            )}
            {convo.online && convo.waiting.length > 0 ? (
                <p role="status" className="border-signal-warning text-text flex flex-wrap items-center gap-2 border-l-2 py-1 pl-3 text-xs">
                    {pluralize(convo.waiting.length, copy.unsent)}
                    <Button tone="link" size="inline" onPress={convo.sendWaiting}>
                        {copy.sendUnsent}
                    </Button>
                </p>
            ) : null}
            {view.closedReason ? (
                <p className="border-border text-text-secondary border-t pt-3 text-sm">{copy.closed[view.closedReason]}</p>
            ) : (
                <MessageComposer threadId={threadId} subject={view.subject} audience={audience} text={convo.text} onText={convo.setText} onSend={convo.submit} />
            )}
        </section>
    );
}

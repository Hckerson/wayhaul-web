"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import MessageItem from "@/components/common/message-item";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import type { MessageDto } from "@/lib/contract/schemas";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { useNow } from "@/lib/hooks/use-now";
import { usePageVisible } from "@/lib/hooks/use-page-visible";
import { latestFromOthers } from "@/lib/messaging/view";
import type { OutboxItem } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    label: string;
    items: readonly MessageDto[];
    outbox: readonly OutboxItem[];
    empty: string;
    hasEarlier: boolean;
    loadingEarlier: boolean;
    onEarlier: () => void;
    onRetry: (item: OutboxItem) => void;
    onDiscard: (clientId: string) => void;
    onSeen: (messageId: string) => void;
}

const { conversation: copy } = MESSAGING_COPY;
const STICK_PX = 48;
const PREVIEW = 80;

export default function ConversationLog({ label, items, outbox, empty, hasEarlier, loadingEarlier, onEarlier, onRetry, onDiscard, onSeen }: Props) {
    const now = useNow();
    const visible = usePageVisible();
    const announce = useAnnounce();
    const scroller = useRef<HTMLDivElement>(null);
    const end = useRef<HTMLDivElement>(null);
    const stuck = useRef(true);
    const height = useRef(0);
    const heard = useRef<string | null>(null);
    const latest = latestFromOthers(items);
    const newest = items.at(-1)?.id ?? null;
    const first = items[0]?.id ?? null;
    const shown = useRef(first);

    useLayoutEffect(() => {
        const box = scroller.current;
        if (!box) return;
        const prepended = shown.current !== null && first !== shown.current;
        if (prepended) box.scrollTop += box.scrollHeight - height.current;
        else if (stuck.current) box.scrollTop = box.scrollHeight;
        height.current = box.scrollHeight;
        shown.current = first;
    }, [first, newest, outbox.length]);

    useEffect(() => {
        if (!latest) return;
        if (heard.current && heard.current !== latest.id) announce({ message: fillTemplate(copy.newMessage, { name: latest.authorName, preview: latest.body.slice(0, PREVIEW) }) });
        heard.current = latest.id;
    }, [latest, announce]);

    useEffect(() => {
        const target = end.current;
        if (!target || !newest || !visible) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry?.isIntersecting) onSeen(newest);
        });
        observer.observe(target);
        return () => observer.disconnect();
    }, [newest, visible, onSeen]);

    const track = () => {
        const box = scroller.current;
        if (box) stuck.current = box.scrollHeight - box.scrollTop - box.clientHeight < STICK_PX;
    };

    return (
        <div ref={scroller} onScroll={track} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-1 py-3">
            <div role="log" aria-live="off" aria-label={label} className="flex flex-col gap-4">
                {hasEarlier ? (
                    <Button tone="link" size="sm" className="self-center" pending={loadingEarlier} pendingLabel={copy.loadingEarlier} onPress={onEarlier}>
                        {copy.earlier}
                    </Button>
                ) : items.length > 0 ? (
                    <p className="haulr-label text-text-muted self-center">{copy.start}</p>
                ) : null}
                {items.length === 0 && outbox.length === 0 ? <p className="text-text-secondary self-center py-6 text-center text-sm">{empty}</p> : null}
                {items.map((message) => (
                    <MessageItem
                        key={message.id}
                        author={message.mine ? null : message}
                        body={message.body}
                        attachments={message.attachments}
                        sentAt={message.sentAt}
                        now={now}
                        delivery={message.mine ? { state: "sent", seenBy: message.seenBy } : null}
                        internal={message.internal}
                    />
                ))}
                {outbox.map((item) => (
                    <MessageItem
                        key={item.clientId}
                        author={null}
                        body={item.body}
                        attachments={item.attachments}
                        sentAt={null}
                        now={now}
                        delivery={item.state === "sending" ? { state: "sending" } : { state: "failed", reason: item.reason, onRetry: () => onRetry(item), onDiscard: () => onDiscard(item.clientId) }}
                    />
                ))}
            </div>
            <div ref={end} aria-hidden className="h-px shrink-0" />
        </div>
    );
}

"use client";
import clsx from "clsx";
import { ListBoxItem } from "react-aria-components";
import type { ThreadDto } from "@/lib/contract/schemas";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { messageTime } from "@/lib/messaging/view";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    thread: ThreadDto;
    now: number | null;
}

const { threads: copy } = MESSAGING_COPY;

export default function ThreadListItem({ thread, now }: Props) {
    const unread = thread.unreadCount > 0;
    const preview = thread.latest ? (thread.latest.preview || pluralize(thread.latest.attachments, copy.attachmentsOnly)) : "";

    return (
        <ListBoxItem
            id={thread.id}
            textValue={thread.subject}
            className={({ isSelected, isFocusVisible }) =>
                clsx(
                    "border-border relative flex cursor-default flex-col gap-1 border-b py-3 pr-3 pl-4 outline-none transition-colors last:border-b-0",
                    isSelected ? "bg-background-muted" : "hover:bg-background-muted/50",
                    isFocusVisible && "ring-text ring-2 ring-inset",
                )
            }
        >
            {({ isSelected }) => (
                <>
                    <span aria-hidden className={clsx("absolute inset-y-0 left-0 w-0.5", isSelected ? "bg-accent" : "bg-transparent")} />
                    <span className="flex items-baseline justify-between gap-3">
                        <span className={clsx("truncate text-sm", unread ? "text-text font-medium" : "text-text-secondary")}>{thread.subject}</span>
                        {thread.latest ? <time className="text-text-muted shrink-0 text-xs">{messageTime(thread.latest.sentAt, now)}</time> : null}
                    </span>
                    <span className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="text-text-muted truncate">{thread.latest ? `${thread.latest.authorName}: ${preview}` : ""}</span>
                        {unread ? (
                            <span className="haulr-label text-accent shrink-0">{pluralize(thread.unreadCount, copy.unreadCount)}</span>
                        ) : thread.closedReason ? (
                            <span className="haulr-label text-text-muted shrink-0">{copy.closed}</span>
                        ) : null}
                    </span>
                </>
            )}
        </ListBoxItem>
    );
}

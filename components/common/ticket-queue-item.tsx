"use client";
import clsx from "clsx";
import { ListBoxItem } from "react-aria-components";
import TicketResponseTarget from "@/components/common/ticket-response-target";
import StatusLabel from "@/components/ui/status-label";
import type { TicketQueueItemDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";

interface Props {
    item: TicketQueueItemDto;
}

const { queue: copy, urgencies, statuses } = SUPPORT_CONSOLE_COPY;
const URGENCY_TONES = { urgent: "danger", high: "warning", normal: "neutral" } as const;

export default function TicketQueueItem({ item }: Props) {
    const holder = item.assignee ? (item.mine ? copy.yours : item.assignee.name) : null;
    const requester = item.requester.matched ? [item.requester.name, item.requester.organisation].filter(Boolean).join(" · ") : copy.unmatched;

    return (
        <ListBoxItem
            id={item.reference}
            textValue={`${item.reference} ${item.subject}`}
            className={({ isSelected, isFocusVisible }) =>
                clsx(
                    "border-border relative flex cursor-default flex-col gap-1 border-b py-2.5 pr-3 pl-4 outline-none transition-colors last:border-b-0",
                    isSelected ? "bg-background-muted" : "hover:bg-background-muted/50",
                    isFocusVisible && "ring-text ring-2 ring-inset",
                )
            }
        >
            {({ isSelected }) => (
                <>
                    <span aria-hidden className={clsx("absolute inset-y-0 left-0 w-0.5", isSelected ? "bg-accent" : item.urgency === "urgent" && !item.firstResponseAt ? "bg-error" : "bg-transparent")} />
                    <span className="flex items-baseline justify-between gap-3">
                        <span className="text-text truncate text-sm">{item.subject}</span>
                        <StatusLabel label={urgencies[item.urgency]} tone={URGENCY_TONES[item.urgency]} className="shrink-0" />
                    </span>
                    <span className="text-text-muted flex min-w-0 flex-wrap gap-x-2 text-xs">
                        <span className="text-text-secondary font-mono">{item.reference}</span>
                        <span aria-hidden>·</span>
                        <span className="truncate">{requester}</span>
                    </span>
                    <span className="flex min-w-0 flex-wrap gap-x-2 text-xs">
                        <TicketResponseTarget item={item} />
                        <span aria-hidden className="text-text-muted">
                            ·
                        </span>
                        <span className="text-text-muted">{statuses[item.status]}</span>
                        {holder ? <span className={item.mine ? "text-text-secondary" : "text-text-muted"}>{holder}</span> : null}
                    </span>
                </>
            )}
        </ListBoxItem>
    );
}

"use client";
import clsx from "clsx";
import { ListBoxItem } from "react-aria-components";
import Countdown from "@/components/ui/countdown";
import type { QuoteDeskItemDto } from "@/lib/contract/schemas";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { laneOf } from "@/lib/ops/quote-desk";
import { QUOTE_DESK } from "@/lib/ops/constants";
import { TIME_MS } from "@/lib/constants";

interface Props {
    item: QuoteDeskItemDto;
}

const { queue: copy } = QUOTE_DESK_COPY;
const WARN_SECONDS = (QUOTE_DESK.warnMinutes[0] * TIME_MS.minute) / TIME_MS.second;

export default function QuoteQueueItem({ item }: Props) {
    const lane = laneOf(item);
    const owner = item.owner ? (item.owner.mine ? copy.mine : item.owner.name) : copy.unclaimed;

    return (
        <ListBoxItem
            id={item.id}
            textValue={lane}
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
                    <span aria-hidden className={clsx("absolute inset-y-0 left-0 w-0.5", isSelected ? "bg-accent" : item.overdue ? "bg-error" : "bg-transparent")} />
                    <span className="flex items-baseline justify-between gap-3">
                        <span className="text-text truncate text-sm">{lane}</span>
                        {item.status !== "requested" ? (
                            <span className="haulr-label text-text-muted shrink-0">{QUOTE_DESK_COPY.request.states[item.status].label}</span>
                        ) : item.overdue ? (
                            <span className="haulr-label text-error shrink-0">{copy.overdue}</span>
                        ) : (
                            <Countdown deadline={item.deadline} format="words" warnAt={WARN_SECONDS} className="shrink-0 text-xs" />
                        )}
                    </span>
                    <span className="text-text-muted flex min-w-0 flex-wrap gap-x-2 text-xs">
                        <span>{item.shipper.name}</span>
                        <span aria-hidden>·</span>
                        <span>{LOAD_COPY.equipment[item.equipment]}</span>
                        <span aria-hidden>·</span>
                        <span>{copy.reasons[item.reason]}</span>
                        <span aria-hidden>·</span>
                        <span className={item.owner?.mine ? "text-text-secondary" : undefined}>{owner}</span>
                    </span>
                </>
            )}
        </ListBoxItem>
    );
}

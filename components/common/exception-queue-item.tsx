"use client";
import clsx from "clsx";
import { ListBoxItem } from "react-aria-components";
import StatusLabel from "@/components/ui/status-label";
import type { ExceptionItemDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { useNow } from "@/lib/hooks/use-now";
import { minutesSince } from "@/lib/loads/tracking";
import { exceptionName } from "@/lib/ops/exceptions";
import { ageOf } from "@/lib/tracking/view";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    item: ExceptionItemDto;
}

const { queue: copy, types, severities } = EXCEPTION_COPY;

export default function ExceptionQueueItem({ item }: Props) {
    const now = useNow();
    const owner = item.owner ? (item.owner.mine ? copy.mine : item.owner.name) : copy.unclaimed;
    const severity = severities[item.severity];

    return (
        <ListBoxItem
            id={item.id}
            textValue={exceptionName(item)}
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
                    <span aria-hidden className={clsx("absolute inset-y-0 left-0 w-0.5", isSelected ? "bg-accent" : item.severity === "critical" || item.severity === "high" ? "bg-error" : "bg-transparent")} />
                    <span className="flex items-baseline justify-between gap-3">
                        <span className="text-text truncate text-sm">{types[item.type]}</span>
                        <StatusLabel label={severity.label} tone={severity.tone} className="shrink-0" />
                    </span>
                    <span className="text-text-muted flex min-w-0 flex-wrap gap-x-2 text-xs">
                        <span className="text-text-secondary font-mono">{item.loadId}</span>
                        <span aria-hidden>·</span>
                        <span>{item.lane}</span>
                    </span>
                    <span className="text-text-muted flex min-w-0 flex-wrap gap-x-2 text-xs">
                        <span className="font-mono tabular-nums">{fillTemplate(copy.risk, { score: String(item.riskScore) })}</span>
                        <span aria-hidden>·</span>
                        <span>{now === null ? "" : fillTemplate(copy.raised, { age: ageOf(minutesSince(item.raisedAt, now)) })}</span>
                        <span aria-hidden>·</span>
                        <span className={item.owner?.mine ? "text-text-secondary" : undefined}>{owner}</span>
                    </span>
                </>
            )}
        </ListBoxItem>
    );
}

"use client";
import clsx from "clsx";
import LaneLabel from "@/components/common/lane-label";
import Countdown from "@/components/ui/countdown";
import StatusLabel from "@/components/ui/status-label";
import { APPROVALS } from "@/lib/approvals/constants";
import { overLimitText } from "@/lib/approvals/view";
import { TIME_MS } from "@/lib/constants";
import type { ApprovalRequestDto } from "@/lib/contract/schemas";
import { APPROVALS_COPY as copy } from "@/lib/data/approvals/copy";
import { FOCUS_RING } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    request: ApprovalRequestDto;
    selected: boolean;
    onSelect: () => void;
}

export default function ApprovalItem({ request, selected, onSelect }: Props) {
    const { subject, amount } = request;
    const over = overLimitText(request);
    const label = fillTemplate(copy.queue.item, {
        type: copy.typeLong[request.type],
        load: request.loadId,
        origin: subject.origin.city,
        destination: subject.destination.city,
        amount: formatMoney(amount.totalCents, amount.currency),
        over,
        requester: request.requester.name,
    });

    return (
        <li>
            <button
                type="button"
                aria-current={selected || undefined}
                aria-label={label}
                onClick={onSelect}
                className={clsx(
                    "border-border flex w-full flex-col gap-1.5 border-l-2 py-2.5 pr-2 pl-3 text-left transition-colors",
                    selected ? "border-l-accent bg-background-muted/60" : "hover:bg-background-muted/40 border-l-transparent",
                    FOCUS_RING,
                )}
            >
                <span className="flex items-center justify-between gap-3">
                    <span className="haulr-label text-text-muted">
                        {copy.types[request.type]} · <span className="font-mono">{request.loadId}</span>
                    </span>
                    {request.status === "pending" ? (
                        <Countdown deadline={request.deadline} format="words" warnAt={APPROVALS.expiringMs / TIME_MS.second} className="text-xs" />
                    ) : (
                        <StatusLabel label={copy.status[request.status]} tone={copy.tones[request.status]} />
                    )}
                </span>
                <span className="haulr-lane truncate text-base">
                    <LaneLabel origin={subject.origin.city} destination={subject.destination.city} />
                </span>
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
                    <span className="text-text font-mono text-sm tabular-nums">{formatMoney(amount.totalCents, amount.currency)}</span>
                    <span className={amount.totalCents > request.limitCents ? "text-signal-warning" : "text-text-muted"}>{over}</span>
                </span>
                <span className="text-text-muted text-xs">{fillTemplate(copy.askedBy, { name: request.requester.name })}</span>
            </button>
        </li>
    );
}

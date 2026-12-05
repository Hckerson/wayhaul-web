"use client";
import type { BidActor } from "@/lib/types";
import type { BidDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { useNow } from "@/lib/hooks/use-now";
import { minutesSince } from "@/lib/loads/tracking";
import { ageOf } from "@/lib/tracking/view";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    bid: Pick<BidDto, "history" | "currency">;
    you: BidActor;
    them: string;
}

const { history: copy } = BIDS_COPY;

export default function BidHistory({ bid, you, them }: Props) {
    const now = useNow();

    return (
        <ol aria-label={copy.label} className="flex flex-col">
            {bid.history.map(({ round, actor, amountCents, at, note }) => (
                <li key={round} className="border-border grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-l py-2 pl-3">
                    <span className="haulr-label text-text-muted">{fillTemplate(copy.round, { round: String(round) })}</span>
                    <span className="flex min-w-0 flex-col gap-0.5 text-xs">
                        <span className="text-text">{fillTemplate(round === 1 ? copy.opened : copy.countered, { party: actor === you ? copy.you : them })}</span>
                        {note ? <span className="text-text-secondary">“{note}”</span> : null}
                        {now === null ? null : <span className="text-text-muted">{ageOf(minutesSince(at, now))}</span>}
                    </span>
                    <span className="text-text font-mono text-sm tabular-nums">{formatMoney(amountCents, bid.currency)}</span>
                </li>
            ))}
        </ol>
    );
}

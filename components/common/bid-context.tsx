"use client";
import type { Ref } from "react";
import Breadcrumbs from "@/components/common/breadcrumbs";
import LaneLabel from "@/components/common/lane-label";
import type { BidListDto, LoadDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { useLoad } from "@/lib/hooks/use-loads";
import { useNow } from "@/lib/hooks/use-now";
import { minutesSince } from "@/lib/loads/tracking";
import { loadFacts, placeName, stopWindow } from "@/lib/loads/view";
import { ageOf } from "@/lib/tracking/view";
import type { Crumb } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    initial: LoadDto;
    trail: readonly Crumb[];
    list: BidListDto | undefined;
    heading: Ref<HTMLHeadingElement>;
}

const { context: copy } = BIDS_COPY;

export default function BidContext({ initial, trail, list, heading }: Props) {
    const { data: load = initial } = useLoad(initial.id, initial);
    const now = useNow();
    const first = load.stops[0];
    const last = load.stops[load.stops.length - 1];
    const facts = [
        { id: "pickup", label: copy.pickup, value: stopWindow(first) },
        { id: "delivery", label: copy.delivery, value: stopWindow(last) },
        { id: "target", label: copy.target, value: list ? formatMoney(list.targetCents, list.currency) : "" },
        { id: "posted", label: copy.posted, value: list && now !== null ? ageOf(minutesSince(list.postedAt, now)) : "" },
    ];

    return (
        <header className="flex flex-col gap-3">
            <Breadcrumbs trail={trail} current={BIDS_COPY.crumb} />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 ref={heading} tabIndex={-1} className="text-text text-h5 tracking-tight outline-none">
                    {BIDS_COPY.title}
                </h1>
                <span className="text-text-muted font-mono text-sm">{load.id}</span>
            </div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <LaneLabel origin={placeName(first)} destination={placeName(last)} />
                {loadFacts(load).map((fact) => (
                    <span key={fact} className="text-text-secondary">
                        <span aria-hidden className="text-text-muted">
                            ·{" "}
                        </span>
                        {fact}
                    </span>
                ))}
            </p>
            <section aria-label={fillTemplate(copy.label, { reference: load.id })}>
                <dl className="grid grid-cols-2 gap-px sm:grid-cols-4">
                    {facts.map(({ id, label, value }) => (
                        <div key={id} className="bg-background-muted/40 flex flex-col gap-1 p-3">
                            <dt className="haulr-label text-text-muted">{label}</dt>
                            <dd className="text-text min-h-5 text-sm tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>
            </section>
        </header>
    );
}

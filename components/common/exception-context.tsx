"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import ExceptionContacts from "@/components/common/exception-contacts";
import Panel from "@/components/ui/panel";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import type { ExceptionDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { loadStatusDisplay } from "@/lib/loads/status";
import { withBack } from "@/lib/navigation/back";
import { stopMoment } from "@/lib/loads/view";
import { exceptionName } from "@/lib/ops/exceptions";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    exception: ExceptionDto;
    back: string;
}

const { context: copy, severities } = EXCEPTION_COPY;

export default function ExceptionContext({ exception, back }: Props) {
    const heading = useRef<HTMLHeadingElement>(null);
    const { load } = exception;
    const zone = load.stops[0].facility.timeZone;
    const money = [
        { id: "shipper", label: copy.shipperPrice, value: load.shipperPrice },
        { id: "carrier", label: copy.carrierPay, value: load.carrierPay },
    ];

    useEffect(() => {
        heading.current?.focus();
    }, [exception.id]);

    return (
        <Panel label={EXCEPTION_COPY.types[exception.type]} aside={<StatusLabel {...severities[exception.severity]} />}>
            <h2 ref={heading} tabIndex={-1} className="text-text text-h6 font-mono tracking-tight outline-none">
                {exceptionName(exception)}
            </h2>
            <section className="flex flex-col gap-1">
                <h3 className="haulr-label text-text-muted">{copy.rule}</h3>
                <p className="text-text text-sm">{exception.rule}</p>
            </section>
            <section className="flex flex-col gap-1">
                <h3 className="haulr-label text-text-muted">{copy.evidence}</h3>
                <ul className="text-text-secondary flex list-disc flex-col gap-1 pl-4 text-xs">
                    {exception.evidence.map((line) => (
                        <li key={line}>{line}</li>
                    ))}
                </ul>
            </section>
            <section className="border-border flex flex-col gap-2 border-t pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="haulr-label text-text-muted">{copy.load}</h3>
                    <Link href={withBack(appRoutes.load(load.id), back)} className="text-text text-xs underline underline-offset-2">
                        {copy.open}
                    </Link>
                </div>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="text-text font-mono">{load.id}</span>
                    <span className="text-text-secondary">{exception.lane}</span>
                    <StatusLabel {...loadStatusDisplay(load.status, load.eta?.late ? "late" : undefined)} />
                </p>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                    {money.map(({ id, label, value }) => (
                        <div key={id} className="flex flex-col gap-1">
                            <dt className="text-text-muted">{label}</dt>
                            <dd className="text-text font-mono tabular-nums">{value ? formatMoney(value.totalCents, value.currency) : "—"}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            <ExceptionContacts contacts={exception.contacts} loadHref={withBack(appRoutes.load(load.id), back)} />
            <section className="border-border flex flex-col gap-2 border-t pt-3">
                <h3 className="haulr-label text-text-muted">{copy.history}</h3>
                <ol className="flex flex-col gap-2 text-xs">
                    {exception.history.map((entry) => (
                        <li key={entry.id} className="flex flex-col gap-0.5">
                            <span className="text-text">{fillTemplate(copy.historyKinds[entry.kind], { name: entry.byName })}</span>
                            <span className="text-text-muted font-mono">{stopMoment(entry.at, zone)}</span>
                            {entry.note ? <span className="text-text-secondary">{entry.note}</span> : null}
                        </li>
                    ))}
                </ol>
            </section>
        </Panel>
    );
}

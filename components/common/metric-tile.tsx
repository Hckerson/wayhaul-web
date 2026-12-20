import Link from "next/link";
import { useId } from "react";
import Toggletip from "@/components/ui/toggletip";
import type { MetricDto } from "@/lib/contract/schemas";
import { METRICS_COPY as copy } from "@/lib/data/dashboard/copy";
import { changeOf, formatMetric } from "@/lib/dashboard/metrics";
import { RECORD_LINK } from "@/lib/ui/constants";

interface Props {
    metric: MetricDto;
    currency: string;
    href?: string;
}

export default function MetricTile({ metric, currency, href }: Props) {
    const nameId = useId();
    const name = copy.names[metric.id];
    const value = metric.value === null ? copy.noValue : formatMetric(metric.unit, metric.value, currency);

    return (
        <div role="group" aria-labelledby={nameId} className="border-border flex min-w-0 flex-col gap-1 border-l-2 py-1 pl-3">
            <span className="flex items-center gap-1.5">
                <span id={nameId} className="haulr-label text-text-muted">
                    {name}
                </span>
                <Toggletip term={name} definition={copy.definitions[metric.id]} />
            </span>
            {metric.withheld ? (
                <span className="text-text-muted text-xs">{copy.withheld}</span>
            ) : (
                <>
                    {href ? (
                        <Link href={href} className={`${RECORD_LINK} text-2xl tracking-tight tabular-nums`}>
                            {value}
                        </Link>
                    ) : (
                        <span className="text-text font-mono text-2xl tracking-tight tabular-nums">{value}</span>
                    )}
                    <span className="text-text-secondary text-xs">{changeOf(metric, currency)}</span>
                </>
            )}
        </div>
    );
}

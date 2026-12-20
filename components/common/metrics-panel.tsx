"use client";
import { useState } from "react";
import MetricTile from "@/components/common/metric-tile";
import SectionState from "@/components/common/section-state";
import UpdatedAge from "@/components/common/updated-age";
import Panel from "@/components/ui/panel";
import SegmentedControl from "@/components/ui/segmented-control";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { MetricDto } from "@/lib/contract/schemas";
import { AGENT_METRICS_COPY, METRICS_COPY as copy } from "@/lib/data/dashboard/copy";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { agingHref } from "@/lib/finance/aging";
import { useMetrics } from "@/lib/hooks/use-metrics";
import type { AnyMetricPeriod, ChoiceOption, MetricScope } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const quiet = (metrics: readonly MetricDto[]) => {
    const shown = metrics.filter(({ withheld }) => !withheld);
    return shown.length > 0 && shown.every(({ sample }) => sample === 0);
};

interface Variant {
    label: string;
    periods: readonly ChoiceOption<AnyMetricPeriod>[];
    initial: AnyMetricPeriod;
    sample: { one: string; other: string };
    empty: string;
    href?: (id: MetricDto["id"]) => string | undefined;
}

const VARIANTS: Record<MetricScope, Variant> = {
    shipper: { label: copy.label, periods: copy.periods, initial: "week", sample: copy.sample, empty: copy.empty },
    agent: { ...AGENT_METRICS_COPY, initial: "shift" },
    receivables: { ...FINANCE_COPY.receivables, periods: [{ value: "now", label: FINANCE_COPY.receivables.period }], initial: "now", href: agingHref },
    quickPay: { ...FINANCE_COPY.quickPay, periods: copy.periods, initial: "week" },
};

interface Props {
    scope?: MetricScope;
}

export default function MetricsPanel({ scope = "shipper" }: Props) {
    const variant = VARIANTS[scope];
    const [period, setPeriod] = useState<AnyMetricPeriod>(variant.initial);
    const metrics = useMetrics(scope, period);
    const announce = useAnnounce();

    const choose = (next: AnyMetricPeriod) => {
        setPeriod(next);
        announce({ message: fillTemplate(copy.announce, { period: variant.periods.find(({ value }) => value === next)?.label ?? next }) });
    };

    return (
        <Panel label={variant.label} aside={variant.periods.length > 1 ? <SegmentedControl label={copy.period} options={variant.periods} value={period} onChange={choose} size="sm" /> : null}>
            <SectionState label={variant.label} query={metrics}>
                {(set) =>
                    quiet(set.metrics) ? (
                        <p className="text-text-secondary text-xs">{variant.empty}</p>
                    ) : (
                        <div className="flex flex-col gap-3">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                                {set.metrics.map((metric) => (
                                    <MetricTile key={metric.id} metric={metric} currency={set.currency} href={variant.href?.(metric.id)} />
                                ))}
                            </div>
                            <p className="text-text-muted flex flex-wrap gap-x-3 text-xs">
                                <span>{pluralize(set.metrics[0]?.sample ?? 0, variant.sample)}</span>
                                <UpdatedAge at={metrics.dataUpdatedAt} template={copy.checked} />
                            </p>
                        </div>
                    )
                }
            </SectionState>
        </Panel>
    );
}

"use client";
import { useState } from "react";
import MetricTile from "@/components/common/metric-tile";
import SectionState from "@/components/common/section-state";
import UpdatedAge from "@/components/common/updated-age";
import Panel from "@/components/ui/panel";
import SegmentedControl from "@/components/ui/segmented-control";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { MetricDto } from "@/lib/contract/schemas";
import { METRICS_COPY as copy } from "@/lib/data/dashboard/copy";
import { useMetrics } from "@/lib/hooks/use-metrics";
import type { MetricPeriod } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const quiet = (metrics: readonly MetricDto[]) => {
    const shown = metrics.filter(({ withheld }) => !withheld);
    return shown.length > 0 && shown.every(({ sample }) => sample === 0);
};

export default function MetricsPanel() {
    const [period, setPeriod] = useState<MetricPeriod>("week");
    const metrics = useMetrics(period);
    const announce = useAnnounce();

    const choose = (next: MetricPeriod) => {
        setPeriod(next);
        announce({ message: fillTemplate(copy.announce, { period: copy.periods.find(({ value }) => value === next)?.label ?? next }) });
    };

    return (
        <Panel label={copy.label} aside={<SegmentedControl label={copy.period} options={copy.periods} value={period} onChange={choose} size="sm" />}>
            <SectionState label={copy.label} query={metrics}>
                {(set) =>
                    quiet(set.metrics) ? (
                        <p className="text-text-secondary text-xs">{copy.empty}</p>
                    ) : (
                        <div className="flex flex-col gap-3">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                                {set.metrics.map((metric) => (
                                    <MetricTile key={metric.id} metric={metric} currency={set.currency} />
                                ))}
                            </div>
                            <p className="text-text-muted flex flex-wrap gap-x-3 text-xs">
                                <span>{pluralize(set.metrics[0]?.sample ?? 0, copy.sample)}</span>
                                <UpdatedAge at={metrics.dataUpdatedAt} template={copy.checked} />
                            </p>
                        </div>
                    )
                }
            </SectionState>
        </Panel>
    );
}

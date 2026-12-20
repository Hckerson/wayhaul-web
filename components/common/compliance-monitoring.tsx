"use client";
import { useEffect, useState } from "react";
import MonitoringEvent from "@/components/common/monitoring-event";
import SectionFailure from "@/components/common/section-failure";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import ProgressLine from "@/components/ui/progress-line";
import SegmentedControl from "@/components/ui/segmented-control";
import { vettingTime } from "@/lib/compliance/view";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";
import { useMonitoringEvents } from "@/lib/hooks/use-compliance";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

const copy = COMPLIANCE_DASHBOARD_COPY.monitoring;
const FILTERS = ["open", "acknowledged"] as const;
const domIdOf = (eventId: string) => `monitoring-${eventId}`;

export default function ComplianceMonitoring() {
    const [filter, setFilter] = useState<(typeof FILTERS)[number]>("open");
    const query = useMonitoringEvents(filter === "acknowledged");
    const [focusNext, setFocusNext] = useState<string | null>(null);
    const [announced, setAnnounced] = useState("");
    const items = query.data?.pages.flatMap((page) => page.items) ?? [];
    const first = query.data?.pages[0];

    useEffect(() => {
        if (!focusNext) return;
        document.getElementById(domIdOf(focusNext))?.focus();
    }, [focusNext, items.length]);

    return (
        <Panel label={copy.label}>
            <SegmentedControl label={copy.filter} size="sm" value={filter} onChange={setFilter} options={FILTERS.map((value) => ({ value, label: copy.filters[value] }))} />
            {first?.registry.source === "unavailable" ? <p className="text-signal-warning text-xs">{fillTemplate(copy.stale, { date: vettingTime(first.registry.fetchedAt) })}</p> : null}
            <p aria-live="polite" className="sr-only">
                {announced}
            </p>
            {query.isPending ? <ProgressLine className="bg-border" /> : null}
            {query.isError ? <SectionFailure label={copy.label} failure={failureFrom(query.error)} onRetry={() => query.refetch()} /> : null}
            {first && items.length === 0 ? <p className="text-text-secondary text-xs">{filter === "open" ? fillTemplate(copy.empty, { date: vettingTime(first.registry.fetchedAt) }) : copy.emptyAcknowledged}</p> : null}
            {items.length ? (
                <ol className="flex flex-col">
                    {items.map((event, index) => (
                        <MonitoringEvent
                            key={event.id}
                            event={event}
                            domId={domIdOf(event.id)}
                            onAcknowledged={() => {
                                setAnnounced(copy.announced);
                                setFocusNext(items[index + 1]?.id ?? null);
                            }}
                        />
                    ))}
                </ol>
            ) : null}
            {query.hasNextPage ? (
                <Button tone="quiet" size="sm" className="self-start" pending={query.isFetchingNextPage} onPress={() => query.fetchNextPage()}>
                    {copy.more}
                </Button>
            ) : null}
        </Panel>
    );
}

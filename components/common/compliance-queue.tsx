"use client";
import { useState } from "react";
import SectionFailure from "@/components/common/section-failure";
import ComplianceQueueItem from "@/components/common/compliance-queue-item";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import ProgressLine from "@/components/ui/progress-line";
import SegmentedControl from "@/components/ui/segmented-control";
import { QUEUE_FILTERS } from "@/lib/compliance/dashboard";
import { vettingTime } from "@/lib/compliance/view";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";
import { useVettingQueue } from "@/lib/hooks/use-compliance";
import type { VettingQueueStatus } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const copy = COMPLIANCE_DASHBOARD_COPY.queue;

export default function ComplianceQueue() {
    const [status, setStatus] = useState<VettingQueueStatus>("open");
    const query = useVettingQueue(status);
    const items = query.data?.pages.flatMap((page) => page.items) ?? [];
    const first = query.data?.pages[0];

    return (
        <Panel label={copy.label} aside={first ? <span className="text-text-muted text-xs">{pluralize(first.total, copy.count)}</span> : null}>
            <SegmentedControl label={copy.filter} size="sm" value={status} onChange={setStatus} options={QUEUE_FILTERS.map((value) => ({ value, label: copy.filters[value] }))} />
            {query.isPending ? <ProgressLine className="bg-border" /> : null}
            {query.isError ? <SectionFailure label={copy.label} failure={failureFrom(query.error)} onRetry={() => query.refetch()} /> : null}
            {first && items.length === 0 ? <p className="text-text-secondary text-xs">{fillTemplate(copy.clear, { date: vettingTime(first.checkedAt) })}</p> : null}
            {items.length ? (
                <ol className="flex flex-col">
                    {items.map((item) => (
                        <ComplianceQueueItem key={item.carrier.id} item={item} />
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

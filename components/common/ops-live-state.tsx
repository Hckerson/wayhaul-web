"use client";
import type { ReactNode } from "react";
import SectionFailure from "@/components/common/section-failure";
import UpdatedAge from "@/components/common/updated-age";
import Button from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import StatusLabel from "@/components/ui/status-label";
import { TIME_MS } from "@/lib/constants";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { useNow } from "@/lib/hooks/use-now";
import { OPS_DASHBOARD } from "@/lib/ops/constants";
import { failureFrom } from "@/lib/utils/action-result";

interface LiveQuery<T> {
    data: T | undefined;
    isError: boolean;
    isFetching: boolean;
    dataUpdatedAt: number;
    error: unknown;
    refetch: () => unknown;
}

interface Props<T> {
    label: string;
    query: LiveQuery<T>;
    wall: boolean;
    children: (data: T) => ReactNode;
}

const copy = OPS_DASHBOARD_COPY.live;

export default function OpsLiveState<T>({ label, query, wall, children }: Props<T>) {
    const now = useNow();
    const { data } = query;
    if (data === undefined) return query.isError ? <SectionFailure label={label} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} /> : <Skeleton lines={3} />;
    const stale = now !== null && now - query.dataUpdatedAt > OPS_DASHBOARD.staleMinutes * TIME_MS.minute;

    return (
        <div className="flex flex-col gap-3">
            {children(data)}
            <p className="text-text-muted flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {stale ? <StatusLabel label={copy.stale} tone="warning" /> : null}
                <UpdatedAge at={query.dataUpdatedAt} template={query.isError ? copy.delayed : copy.updated} />
                {query.isError && !wall ? (
                    <Button tone="ghost" size="sm" pending={query.isFetching} onPress={() => void query.refetch()}>
                        {copy.retry}
                    </Button>
                ) : null}
            </p>
        </div>
    );
}

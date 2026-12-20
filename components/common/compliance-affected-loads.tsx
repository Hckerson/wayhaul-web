"use client";
import Link from "next/link";
import { useState } from "react";
import SectionFailure from "@/components/common/section-failure";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import ProgressLine from "@/components/ui/progress-line";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { COMPLIANCE_DASHBOARD } from "@/lib/compliance/constants";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";
import { useAffectedLoads } from "@/lib/hooks/use-compliance";
import { loadStatusDisplay } from "@/lib/loads/status";
import { stopWindow } from "@/lib/loads/view";
import { EXCEPTION_PARAMS } from "@/lib/ops/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

const copy = COMPLIANCE_DASHBOARD_COPY.affected;
const LINK = "text-text hover:text-accent text-xs underline underline-offset-4";

export default function ComplianceAffectedLoads() {
    const [limit, setLimit] = useState<number>(COMPLIANCE_DASHBOARD.pageSize);
    const query = useAffectedLoads(limit);
    const items = query.data?.items ?? [];

    return (
        <Panel label={copy.label}>
            <p className="text-text-muted text-xs">{copy.intro}</p>
            {query.isPending ? <ProgressLine className="bg-border" /> : null}
            {query.isError ? <SectionFailure label={copy.label} failure={failureFrom(query.error)} onRetry={() => query.refetch()} /> : null}
            {query.isSuccess && items.length === 0 ? <p className="text-text-secondary text-xs">{copy.empty}</p> : null}
            {items.length ? (
                <ol className="flex flex-col">
                    {items.map((load) => {
                        const status = loadStatusDisplay(load.status);
                        const pickup = stopWindow({ windowStart: load.origin.windowStart, windowEnd: load.origin.windowEnd, facility: { timeZone: load.origin.timeZone } });
                        return (
                            <li key={load.id} className="border-border flex flex-col gap-1 border-b py-2 first:pt-0 last:border-b-0 last:pb-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link href={appRoutes.load(load.id)} className="text-text font-mono text-sm underline-offset-4 hover:underline">
                                        {load.id}
                                    </Link>
                                    <StatusLabel label={status.label} tone={status.tone} />
                                    <span className="text-text-secondary text-xs">{load.carrier?.name}</span>
                                </div>
                                <p className="text-text-muted text-xs">{fillTemplate(copy.pickup, { window: pickup })}</p>
                                {load.complianceExceptionId ? (
                                    <Link href={`${appRoutes.exceptions()}${queryString({ [EXCEPTION_PARAMS.exception]: load.complianceExceptionId })}`} className={LINK}>
                                        {fillTemplate(copy.exception, { load: load.id })}
                                    </Link>
                                ) : (
                                    <p className="text-text-muted text-xs">{copy.noException}</p>
                                )}
                            </li>
                        );
                    })}
                </ol>
            ) : null}
            {query.data?.nextCursor && limit < COMPLIANCE_DASHBOARD.maxPageSize ? (
                <Button tone="quiet" size="sm" className="self-start" pending={query.isFetching} onPress={() => setLimit(COMPLIANCE_DASHBOARD.maxPageSize)}>
                    {copy.more}
                </Button>
            ) : null}
        </Panel>
    );
}

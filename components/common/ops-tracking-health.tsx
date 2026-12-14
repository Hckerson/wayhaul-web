"use client";
import Link from "next/link";
import OpsLiveState from "@/components/common/ops-live-state";
import Panel from "@/components/ui/panel";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { useTrackingHealth } from "@/lib/hooks/use-tracking-health";
import { ageOf } from "@/lib/tracking/view";
import { RECORD_LINK } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    wall: boolean;
}

const copy = OPS_DASHBOARD_COPY.tracking;

export default function OpsTrackingHealth({ wall }: Props) {
    const query = useTrackingHealth();

    return (
        <Panel label={copy.label}>
            <OpsLiveState label={copy.label} query={query} wall={wall}>
                {(health) => (
                    <>
                        {health.compliance === null ? (
                            <p className="text-text-secondary text-sm">{copy.none}</p>
                        ) : (
                            <p className="text-text font-mono text-lg tabular-nums">
                                {fillTemplate(copy.summary, { percent: String(health.compliance), count: String(health.inTransit), stale: String(health.stale.length) })}
                            </p>
                        )}
                        <p className="text-text-muted text-xs">{fillTemplate(copy.thresholds, { stale: String(health.staleMinutes), exception: String(health.exceptionMinutes) })}</p>
                        {health.stale.length ? (
                            <ul className="divide-border border-border flex flex-col divide-y border-t text-sm">
                                {health.stale.map((load) => (
                                    <li key={load.loadId} className="flex items-center justify-between gap-3 py-2">
                                        <Link href={appRoutes.load(load.loadId)} className={RECORD_LINK}>
                                            {fillTemplate(copy.staleLoad, { load: load.reference, age: ageOf(load.minutesSince) })}
                                        </Link>
                                        {load.exception ? <StatusLabel label={copy.exception} tone="danger" /> : null}
                                    </li>
                                ))}
                            </ul>
                        ) : health.inTransit ? (
                            <p className="text-text-secondary text-xs">{copy.allFresh}</p>
                        ) : null}
                    </>
                )}
            </OpsLiveState>
        </Panel>
    );
}

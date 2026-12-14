"use client";
import AttentionQueue from "@/components/common/attention-queue";
import MetricsPanel from "@/components/common/metrics-panel";
import OpsCoverageRisk from "@/components/common/ops-coverage-risk";
import OpsExceptionVolume from "@/components/common/ops-exception-volume";
import OpsTrackingHealth from "@/components/common/ops-tracking-health";
import Switch from "@/components/ui/switch";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { useOpsWall } from "@/lib/hooks/use-ops-wall";

interface Props {
    canAct: boolean;
}

export default function OpsDashboard({ canAct }: Props) {
    const { wall, setWall } = useOpsWall();

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1 self-end">
                <Switch size="sm" label={OPS_DASHBOARD_COPY.wall} isSelected={wall} onChange={setWall} />
                <p className="text-text-muted text-xs">{OPS_DASHBOARD_COPY.wallHint}</p>
            </div>
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
                <div className="flex min-w-0 flex-col gap-4">
                    <OpsExceptionVolume wall={wall} />
                    <OpsCoverageRisk canAct={canAct} wall={wall} />
                </div>
                <div className="flex min-w-0 flex-col gap-4">
                    <OpsTrackingHealth wall={wall} />
                    {canAct ? <MetricsPanel scope="agent" /> : null}
                    {wall ? null : <AttentionQueue scope="ops" />}
                </div>
            </div>
        </div>
    );
}

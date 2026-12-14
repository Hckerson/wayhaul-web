"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import OpsExceptionCounts from "@/components/common/ops-exception-counts";
import OpsLiveState from "@/components/common/ops-live-state";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import { HTTP_STATUS } from "@/lib/constants";
import type { ExceptionSummaryDto } from "@/lib/contract/schemas";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { useClaimNext, useExceptionSummary } from "@/lib/hooks/use-exceptions";
import { useNow } from "@/lib/hooks/use-now";
import { minutesSince } from "@/lib/loads/tracking";
import { EXCEPTION_PARAMS } from "@/lib/ops/constants";
import { exceptionName } from "@/lib/ops/exceptions";
import { ageOf } from "@/lib/tracking/view";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    wall: boolean;
}

const copy = OPS_DASHBOARD_COPY.volume;
const URGENT = new Set(["high", "critical"]);
const urgentOf = (summary: ExceptionSummaryDto) => summary.counts.filter(({ severity }) => URGENT.has(severity)).reduce((sum, { count }) => sum + count, 0);

export default function OpsExceptionVolume({ wall }: Props) {
    const query = useExceptionSummary();
    const claimNext = useClaimNext();
    const announce = useAnnounce();
    const router = useRouter();
    const now = useNow();
    const told = useRef<number | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const summary = query.data;

    useEffect(() => {
        if (!summary) return;
        const urgent = urgentOf(summary);
        if (!wall && told.current !== null && urgent > told.current) announce({ message: pluralize(urgent - told.current, copy.newHigh) });
        told.current = urgent;
    }, [summary, wall, announce]);

    const claim = () => {
        setProblem(null);
        claimNext.mutate(undefined, {
            onSuccess: (exception) => {
                announce({ message: fillTemplate(copy.claimed, { name: exceptionName(exception) }) });
                router.push(`${appRoutes.exceptions()}${queryString({ [EXCEPTION_PARAMS.exception]: exception.id })}`);
            },
            onError: (error) => {
                const failure = failureFrom(error);
                setProblem(failure?.status === HTTP_STATUS.notFound ? copy.nothing : failure ? errorMessage(failure) : null);
            },
        });
    };
    const age = (iso: string | null, template: string) => (iso && now !== null ? fillTemplate(template, { age: ageOf(minutesSince(iso, now)) }) : null);

    return (
        <Panel
            label={copy.label}
            aside={
                summary?.canClaim && !wall ? (
                    <Button tone="ink" size="sm" pending={claimNext.isPending} pendingLabel={copy.claiming} onPress={claim}>
                        {copy.claimNext}
                    </Button>
                ) : null
            }
        >
            <OpsLiveState label={copy.label} query={query} wall={wall}>
                {(data) => (
                    <>
                        {data.open === 0 ? (
                            <p className="text-text-secondary text-sm">{copy.empty}</p>
                        ) : (
                            <>
                                <p className="text-text flex flex-wrap gap-x-4 gap-y-1 font-mono text-lg tabular-nums">
                                    <span>{pluralize(data.open, copy.open)}</span>
                                    <span>{pluralize(data.unclaimed, copy.unclaimed)}</span>
                                    {data.canClaim ? <span>{pluralize(data.mine, copy.mine)}</span> : null}
                                </p>
                                <p className="text-text-secondary flex flex-wrap gap-x-4 text-xs">
                                    <span>{age(data.oldestOpenAt, copy.oldestOpen)}</span>
                                    <span>{age(data.oldestUnclaimedAt, copy.oldestUnclaimed)}</span>
                                </p>
                                <OpsExceptionCounts counts={data.counts} linked={data.canClaim && !wall} />
                            </>
                        )}
                        {data.canClaim ? null : <p className="text-text-muted text-xs">{copy.readOnly}</p>}
                        {problem ? (
                            <p role="alert" className="text-error text-xs">
                                {problem}
                            </p>
                        ) : null}
                    </>
                )}
            </OpsLiveState>
        </Panel>
    );
}

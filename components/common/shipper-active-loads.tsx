"use client";
import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef } from "react";
import SectionState from "@/components/common/section-state";
import UpdatedAge from "@/components/common/updated-age";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import type { LoadCountDto } from "@/lib/contract/schemas";
import { SHIPPER_DASHBOARD_COPY } from "@/lib/data/dashboard/copy";
import { ACTIVE_GROUPS } from "@/lib/dashboard/constants";
import { useLoadCounts } from "@/lib/hooks/use-loads";
import { stageStatuses } from "@/lib/loads/shipments";
import { FOCUS_RING } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

const { loads: copy } = SHIPPER_DASHBOARD_COPY;

const groupsOf = (counts: readonly LoadCountDto[]) =>
    ACTIVE_GROUPS.map((group) => {
        const mine = counts.filter(({ status }) => group.statuses.some((candidate) => candidate === status));
        return { ...group, count: mine.reduce((sum, { count }) => sum + count, 0), late: mine.reduce((sum, { late }) => sum + late, 0) };
    });

export default function ShipperActiveLoads() {
    const counts = useLoadCounts();
    const announce = useAnnounce();
    const lateBefore = useRef<number | null>(null);
    const late = counts.data ? groupsOf(counts.data).reduce((sum, group) => sum + group.late, 0) : null;

    useEffect(() => {
        if (late === null) return;
        if (lateBefore.current !== null && late > lateBefore.current) announce({ message: fillTemplate(copy.openLate, { count: String(late) }) });
        lateBefore.current = late;
    }, [late, announce]);

    return (
        <Panel label={copy.label} aside={counts.data ? <span className="text-text-muted text-xs"><UpdatedAge at={counts.dataUpdatedAt} template={copy.checked} /></span> : null}>
            <SectionState label={copy.label} query={counts} isEmpty={(data) => groupsOf(data).every(({ count }) => count === 0)} empty={<p className="text-text-secondary text-xs">{copy.empty}</p>}>
                {(data) => (
                    <ul className="grid grid-cols-2 gap-px sm:grid-cols-4">
                        {groupsOf(data).map(({ id, count, late: behind, stage }) => (
                            <li key={id} className="bg-background-muted/40 flex flex-col gap-1 p-3">
                                <Link
                                    href={`${appRoutes.shipments()}${queryString({ status: stageStatuses(stage).join(",") })}`}
                                    aria-label={fillTemplate(copy.open, { count: String(count), group: copy.groups[id].toLowerCase(), stage: copy.stages[stage] })}
                                    className={clsx("flex flex-col gap-1", FOCUS_RING)}
                                >
                                    <span className="haulr-label text-text-muted">{copy.groups[id]}</span>
                                    <span className="text-text font-mono text-3xl tracking-tight tabular-nums">{count}</span>
                                </Link>
                                {behind > 0 ? (
                                    <Link
                                        href={`${appRoutes.shipments()}${queryString({ late: "true" })}`}
                                        aria-label={fillTemplate(copy.openLate, { count: String(behind) })}
                                        className={clsx("text-signal-warning min-h-6 self-start text-xs", FOCUS_RING)}
                                    >
                                        {fillTemplate(copy.late, { count: String(behind) })}
                                    </Link>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                )}
            </SectionState>
        </Panel>
    );
}

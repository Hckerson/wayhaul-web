import clsx from "clsx";
import Link from "next/link";
import AssignLoadButton from "@/components/common/assign-load-button";
import AssignmentDeadline from "@/components/common/assignment-deadline";
import LaneLabel from "@/components/common/lane-label";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { CARRIER_DASHBOARD } from "@/lib/carrier/constants";
import type { LoadSummaryDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { assignmentDeadline } from "@/lib/fleet/time";
import { placeLabel, shortMoment } from "@/lib/loads/shipments";
import { loadStatusDisplay } from "@/lib/loads/status";
import { healthOf, minutesSince } from "@/lib/loads/tracking";
import { withBack } from "@/lib/navigation/back";
import { ageOf } from "@/lib/tracking/view";
import { RECORD_LINK } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    load: LoadSummaryDto;
    now: number | null;
    back: string;
    canAssign: boolean;
}

const copy = CARRIER_COPY.active;

const HEALTH_TONE = { fresh: "text-text-secondary", stale: "text-signal-warning", exception: "text-signal-danger" } as const;

const beforePickup = (status: LoadSummaryDto["status"]) => CARRIER_DASHBOARD.beforePickup.some((candidate) => candidate === status);

export default function CarrierActiveLoad({ load, now, back, canAssign }: Props) {
    const stop = beforePickup(load.status) ? load.origin : load.destination;
    const needsDriver = load.status === "Booked";
    const health = load.lastPositionAt && now !== null ? healthOf(load.lastPositionAt, now) : null;

    return (
        <div className="grid gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_auto] sm:items-start">
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link href={withBack(appRoutes.load(load.id), back)} className={clsx(RECORD_LINK, "text-sm")}>
                        {load.id}
                    </Link>
                    <StatusLabel {...loadStatusDisplay(load.status)} />
                </div>
                <LaneLabel origin={placeLabel(load.origin)} destination={placeLabel(load.destination)} />
                <p className="text-text-secondary text-xs">{fillTemplate(copy.next, { place: placeLabel(stop), time: shortMoment(stop.windowStart, stop.timeZone) })}</p>
                {needsDriver ? (
                    <AssignmentDeadline deadline={new Date(assignmentDeadline(load.origin.windowStart)).toISOString()} timeZone={load.origin.timeZone} />
                ) : load.lastPositionAt && load.lastPositionCity && health && now !== null ? (
                    <p className={clsx("text-xs", HEALTH_TONE[health])}>
                        {fillTemplate(copy.position, { age: ageOf(minutesSince(load.lastPositionAt, now)), city: load.lastPositionCity })}
                        {copy.health[health] ? ` · ${copy.health[health]}` : ""}
                    </p>
                ) : (
                    <p className="text-text-muted text-xs">{copy.noPosition}</p>
                )}
            </div>
            {needsDriver && canAssign ? <AssignLoadButton loadId={load.id} /> : null}
        </div>
    );
}

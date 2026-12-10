import clsx from "clsx";
import Link from "next/link";
import AssignmentDeadline from "@/components/common/assignment-deadline";
import LaneLabel from "@/components/common/lane-label";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { CARRIER_DASHBOARD } from "@/lib/carrier/constants";
import type { LoadSummaryDto } from "@/lib/contract/schemas";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { TIME_MS } from "@/lib/constants";
import { CURRENCY } from "@/lib/loads/constants";
import { placeLabel, shortMoment } from "@/lib/loads/shipments";
import { loadStatusDisplay } from "@/lib/loads/status";
import { healthOf, minutesSince } from "@/lib/loads/tracking";
import { withBack } from "@/lib/navigation/back";
import { ageOf } from "@/lib/tracking/view";
import { RECORD_LINK } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import type { TableColumn } from "@/lib/types";

const copy = CARRIER_LOADS_COPY;
const { columns: label } = copy;
const HEALTH_TONE = { fresh: "", stale: "text-signal-warning", exception: "text-signal-danger" } as const;

const status = (row: LoadSummaryDto, back: string | null) => (
    <span className="flex flex-col items-start gap-1">
        <StatusLabel {...loadStatusDisplay(row.status)} />
        {row.openAmendment ? (
            row.openAmendment.lapsed ? (
                <Link href={withBack(appRoutes.amendment(row.id, row.openAmendment.id), back)} className={clsx(RECORD_LINK, "text-signal-danger font-sans text-xs")}>
                    {copy.amendment.lapsed}
                </Link>
            ) : (
                <Link href={withBack(appRoutes.amendment(row.id, row.openAmendment.id), back)} className={clsx(RECORD_LINK, "text-signal-warning font-sans text-xs")}>
                    {fillTemplate(copy.amendment.open, { time: shortMoment(row.openAmendment.respondBy, row.origin.timeZone) })}
                </Link>
            )
        ) : null}
    </span>
);

const driver = ({ assignment, assignBy, origin }: LoadSummaryDto, now: number) => {
    if (assignment) return assignment.truckUnit ? fillTemplate(copy.assigned, { driver: assignment.driverName, truck: assignment.truckUnit }) : fillTemplate(copy.noTruck, { driver: assignment.driverName });
    if (!assignBy) return <span className="text-text-muted">{copy.unassigned}</span>;
    const soon = Date.parse(assignBy) - now <= CARRIER_DASHBOARD.assignWarnHours * TIME_MS.hour;
    return (
        <span className="flex flex-col gap-0.5">
            <span className={soon ? "text-signal-warning" : "text-text-muted"}>{copy.unassigned}</span>
            <AssignmentDeadline deadline={assignBy} timeZone={origin.timeZone} />
        </span>
    );
};

const seen = ({ lastPositionAt, lastPositionCity }: LoadSummaryDto, now: number) => {
    if (!lastPositionAt || !lastPositionCity) return <span className="text-text-muted">{copy.noPosition}</span>;
    const health = healthOf(lastPositionAt, now);
    const text = fillTemplate(copy.position, { place: lastPositionCity, age: ageOf(minutesSince(lastPositionAt, now)) });
    return <span className={HEALTH_TONE[health]}>{health === "fresh" ? text : `${text} · ${copy.health[health]}`}</span>;
};

const delivery = ({ eta, destination }: LoadSummaryDto) =>
    eta ? (
        <span className={eta.late ? "text-signal-warning" : undefined}>{fillTemplate(copy.eta, { time: shortMoment(eta.at, destination.timeZone) })}</span>
    ) : (
        shortMoment(destination.windowStart, destination.timeZone)
    );

export const carrierLoadColumns = (now: number, back: string | null): readonly TableColumn<LoadSummaryDto>[] => [
    {
        key: "load",
        label: label.load,
        rowHeader: true,
        width: "8.5rem",
        cell: (row) => (
            <Link href={withBack(appRoutes.load(row.id), back)} className={RECORD_LINK}>
                {row.id}
            </Link>
        ),
    },
    { key: "lane", label: label.lane, cell: (row) => <LaneLabel origin={placeLabel(row.origin)} destination={placeLabel(row.destination)} /> },
    { key: "status", label: label.status, width: "11rem", phone: "aside", cell: (row) => status(row, back) },
    { key: "pickup", label: label.pickup, width: "9.5rem", sortable: true, cell: (row) => shortMoment(row.origin.windowStart, row.origin.timeZone) },
    { key: "delivery", label: label.delivery, width: "10rem", sortable: true, cell: delivery },
    { key: "driver", label: label.driver, width: "12rem", cell: (row) => driver(row, now) },
    { key: "seen", label: label.seen, width: "11rem", phone: "hidden", cell: (row) => seen(row, now) },
    {
        key: "pay",
        label: label.pay,
        width: "7rem",
        cell: (row) => (row.carrierPayCents === null ? <span className="text-text-muted">—</span> : <span className="font-mono tabular-nums">{formatMoney(row.carrierPayCents, CURRENCY)}</span>),
    },
];

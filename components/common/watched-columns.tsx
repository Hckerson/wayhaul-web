import type { ReactNode } from "react";
import LaneLabel from "@/components/common/lane-label";
import StatusLabel from "@/components/ui/status-label";
import type { WatchedLoadDto } from "@/lib/contract/schemas";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { dayName, shortTime } from "@/lib/tracking/view";
import type { SignalTone, TableColumn } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";

const { watched: copy } = SAVED_COPY;

const TONES: Record<WatchedLoadDto["availability"], SignalTone> = { open: "live", bookedByYou: "success", taken: "muted", closed: "muted" };

export const watchedColumns = (action: (load: WatchedLoadDto) => ReactNode): TableColumn<WatchedLoadDto>[] => [
    {
        key: "lane",
        label: copy.lane,
        rowHeader: true,
        width: "34%",
        cell: (load) => (
            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="haulr-lane truncate text-sm">
                    <LaneLabel origin={load.origin.city} destination={load.destination.city} />
                </span>
                <span className="text-text-muted font-mono text-xs">{load.loadId}</span>
            </span>
        ),
    },
    { key: "pickup", label: copy.pickup, phone: "aside", cell: (load) => <span className="text-text-secondary text-xs">{`${dayName(load.pickupStart, load.timeZone)} ${shortTime(load.pickupStart, load.timeZone)}`}</span> },
    {
        key: "pay",
        label: copy.pay,
        align: "end",
        cell: (load) => <span className="text-text font-mono text-sm tabular-nums">{load.carrierPayCents === null ? copy.payHidden : formatMoney(load.carrierPayCents, load.currency)}</span>,
    },
    { key: "state", label: copy.state, cell: (load) => <StatusLabel label={copy.availability[load.availability]} tone={TONES[load.availability]} /> },
    { key: "action", label: copy.actions, align: "end", cell: action },
];

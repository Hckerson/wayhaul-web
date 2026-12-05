import { format, parseISO } from "date-fns";
import Link from "next/link";
import LaneLabel from "@/components/common/lane-label";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import type { SettlementRowDto } from "@/lib/contract/schemas";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { placeLabel } from "@/lib/loads/shipments";
import { withBack } from "@/lib/navigation/back";
import { RECORD_LINK } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import type { SettlementStatus, SignalTone, TableColumn } from "@/lib/types";

const copy = SETTLEMENTS_COPY;
const DAY_LABEL = "EEE d MMM";
const TONES: Record<SettlementStatus, SignalTone> = { scheduled: "neutral", processing: "live", paid: "success", failed: "danger", disputed: "warning" };

const money = (cents: number | null, currency: string) =>
    cents === null ? <span className="text-text-muted">{copy.hiddenAmount}</span> : <span className="font-mono tabular-nums">{formatMoney(cents, currency)}</span>;

const when = ({ status, expectedDate, paidAt }: SettlementRowDto) => {
    if (status === "paid" && paidAt) return fillTemplate(copy.paidOn, { date: format(Date.parse(paidAt), DAY_LABEL) });
    return expectedDate ? fillTemplate(copy.expected, { date: format(parseISO(expectedDate), DAY_LABEL) }) : "";
};

const status = (row: SettlementRowDto) => (
    <span className="flex flex-col items-start gap-1">
        <StatusLabel label={copy.statuses[row.status]} tone={TONES[row.status]} />
        {row.heldCents !== null && row.heldCents > 0 ? <span className="text-signal-warning text-xs">{fillTemplate(copy.held, { amount: formatMoney(row.heldCents, row.currency) })}</span> : null}
        {row.failureReason ? <span className="text-signal-danger text-xs text-pretty">{row.failureReason}</span> : null}
    </span>
);

export const settlementColumns = (back: string | null): readonly TableColumn<SettlementRowDto>[] => [
    {
        key: "load",
        label: copy.columns.load,
        rowHeader: true,
        width: "9rem",
        cell: (row) => (
            <span className="flex flex-col gap-0.5">
                <Link href={withBack(appRoutes.load(row.loadId), back)} className={RECORD_LINK}>
                    {row.loadId}
                </Link>
                <LaneLabel origin={placeLabel(row.origin)} destination={placeLabel(row.destination)} />
            </span>
        ),
    },
    { key: "shipper", label: copy.columns.shipper, width: "10rem", phone: "hidden", cell: (row) => row.shipper.name },
    { key: "status", label: copy.columns.status, width: "12rem", phone: "aside", cell: status },
    { key: "expected", label: copy.columns.date, width: "9.5rem", sortable: true, cell: when },
    { key: "gross", label: copy.columns.gross, width: "7.5rem", align: "end", cell: (row) => money(row.grossCents, row.currency) },
    { key: "deductions", label: copy.columns.deductions, width: "7.5rem", align: "end", phone: "hidden", cell: (row) => money(row.deductionsCents, row.currency) },
    { key: "net", label: copy.columns.net, width: "7.5rem", align: "end", cell: (row) => money(row.netCents, row.currency) },
];

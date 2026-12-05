"use client";
import { getLocalTimeZone } from "@internationalized/date";
import Link from "next/link";
import { useState } from "react";
import SectionFailure from "@/components/common/section-failure";
import DataTable from "@/components/ui/data-table";
import Skeleton from "@/components/ui/skeleton";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import type { ComparableLoadDto } from "@/lib/contract/schemas";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { useLaneEvidence } from "@/lib/hooks/use-quote-desk";
import { useNow } from "@/lib/hooks/use-now";
import { withBack } from "@/lib/navigation/back";
import { minutesSince } from "@/lib/loads/tracking";
import { CURRENCY } from "@/lib/loads/constants";
import { ageOf, dayName } from "@/lib/tracking/view";
import type { TableColumn, TableSort } from "@/lib/types";
import { RECORD_LINK } from "@/lib/ui/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    requestId: string;
    back: string;
}

const { evidence: copy } = QUOTE_DESK_COPY;
const money = (cents: number) => formatMoney(cents, CURRENCY);
const SORT_KEYS: Record<string, (row: ComparableLoadDto) => number> = {
    delivered: (row) => Date.parse(row.deliveredAt),
    price: (row) => row.shipperPriceCents,
    pay: (row) => row.carrierPayCents,
};

export default function QuoteEvidence({ requestId, back }: Props) {
    const evidence = useLaneEvidence(requestId);
    const now = useNow();
    const zone = getLocalTimeZone();
    const [sort, setSort] = useState<TableSort>({ column: "delivered", direction: "descending" });
    const direction = sort.direction === "ascending" ? 1 : -1;
    const rows = [...(evidence.data?.comparables ?? [])].sort((first, second) => direction * (SORT_KEYS[sort.column](first) - SORT_KEYS[sort.column](second)));
    const market = evidence.data?.market ?? null;

    const columns: TableColumn<ComparableLoadDto>[] = [
        {
            key: "load",
            label: copy.columns.load,
            rowHeader: true,
            cell: (row) => (
                <Link href={withBack(appRoutes.load(row.loadId), back)} className={RECORD_LINK}>
                    {row.loadId}
                </Link>
            ),
        },
        { key: "delivered", label: copy.columns.delivered, sortable: true, cell: (row) => dayName(row.deliveredAt, zone) },
        { key: "miles", label: copy.columns.miles, align: "end", phone: "hidden", cell: (row) => row.miles.toLocaleString() },
        { key: "price", label: copy.columns.price, align: "end", sortable: true, cell: (row) => money(row.shipperPriceCents) },
        { key: "pay", label: copy.columns.pay, align: "end", sortable: true, cell: (row) => money(row.carrierPayCents) },
        { key: "outcome", label: copy.columns.outcome, phone: "aside", cell: (row) => <StatusLabel label={row.onTime ? copy.onTime : copy.late} tone={row.onTime ? "success" : "warning"} /> },
    ];

    if (evidence.isError) return <SectionFailure label={copy.label} failure={failureFrom(evidence.error)} onRetry={() => void evidence.refetch()} />;

    return (
        <section aria-label={copy.label} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h3 className="haulr-label text-text-muted">{copy.market}</h3>
                {evidence.isPending ? (
                    <Skeleton lines={2} />
                ) : market ? (
                    <>
                        <p className="text-text text-lg tabular-nums">{fillTemplate(copy.range, { low: money(market.lowCents), high: money(market.highCents), perMile: money(market.perMileCents) })}</p>
                        <p className="text-text-muted text-xs">{fillTemplate(copy.source, { source: market.source, age: now === null ? "" : ageOf(minutesSince(market.asOf, now)) })}</p>
                    </>
                ) : (
                    <p className="text-text-secondary text-sm">{copy.unavailable}</p>
                )}
            </div>
            <DataTable
                caption={copy.comparables}
                count={evidence.data ? rows.length : undefined}
                columns={columns}
                rows={rows}
                rowKey={(row) => row.loadId}
                sort={sort}
                onSortChange={setSort}
                loading={evidence.isPending}
                empty={<span className="text-text-secondary text-xs">{copy.none}</span>}
            />
        </section>
    );
}

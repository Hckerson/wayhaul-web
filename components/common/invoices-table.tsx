"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import DataTable from "@/components/ui/data-table";
import Pagination from "@/components/ui/pagination";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { INVOICE_SORTS } from "@/lib/billing/constants";
import { NO_INVOICE_FILTERS } from "@/lib/billing/invoice-list";
import { invoiceDay } from "@/lib/billing/invoice-view";
import type { InvoiceListItemDto } from "@/lib/contract/schemas";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import { withBack } from "@/lib/navigation/back";
import type { InvoiceSort, TableColumn, TableSelection, TableSort } from "@/lib/types";
import { RECORD_LINK } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    rows: readonly InvoiceListItemDto[];
    total: number | undefined;
    loading: boolean;
    failed: boolean;
    onRetry: () => void;
    sort: InvoiceSort;
    onSort: (sort: InvoiceSort) => void;
    back: string;
    selection: TableSelection | undefined;
    hasMore: boolean;
    loadingMore: boolean;
    onLoadMore: () => void;
    empty: ReactNode;
}

const { table: copy } = INVOICES_COPY;
const money = (cents: number, row: InvoiceListItemDto) => formatMoney(cents, row.currency);
const muted = (text: string) => <span className="text-text-muted">{text}</span>;

const tableSort = (sort: InvoiceSort): TableSort => ({ column: sort.replace("-", ""), direction: sort.startsWith("-") ? "descending" : "ascending" });
const invoiceSort = ({ column, direction }: TableSort) => INVOICE_SORTS.find((sort) => sort === (direction === "descending" ? `-${column}` : column)) ?? NO_INVOICE_FILTERS.sort;

const columns = (back: string): TableColumn<InvoiceListItemDto>[] => [
    {
        key: "invoice",
        label: copy.columns.invoice,
        rowHeader: true,
        width: "9rem",
        cell: (row) => (
            <Link href={withBack(appRoutes.invoice(row.id), back)} className={RECORD_LINK}>
                {row.number}
            </Link>
        ),
    },
    { key: "load", label: copy.columns.load, width: "8.5rem", phone: "hidden", cell: (row) => <span className="text-text-secondary font-mono">{row.loadId}</span> },
    { key: "lane", label: copy.columns.lane, phone: "hidden", cell: (row) => fillTemplate(copy.lane, { origin: row.origin, destination: row.destination }) },
    { key: "carrier", label: copy.columns.carrier, width: "9rem", phone: "hidden", cell: (row) => row.carrier?.name ?? muted(copy.none) },
    { key: "issued", label: copy.columns.issued, width: "7.5rem", sortable: true, phone: "hidden", cell: (row) => invoiceDay(row.issuedAt) },
    {
        key: "due",
        label: copy.columns.due,
        width: "8rem",
        sortable: true,
        phone: "aside",
        cell: (row) => (
            <span className="flex flex-col">
                <span>{invoiceDay(row.dueAt)}</span>
                {row.overdue ? <span className="haulr-label text-error">{copy.overdue}</span> : null}
            </span>
        ),
    },
    { key: "amount", label: copy.columns.amount, align: "end", width: "7.5rem", sortable: true, cell: (row) => <span className="tabular-nums">{money(row.totalCents, row)}</span> },
    {
        key: "balance",
        label: copy.columns.balance,
        align: "end",
        width: "9rem",
        cell: (row) => (
            <span className="flex flex-col items-end">
                <span className="text-text tabular-nums">{money(row.payableCents, row)}</span>
                {row.disputedCents > 0 ? (
                    <span className="text-text-muted text-xs">{fillTemplate(copy.disputedSplit, { disputed: money(row.disputedCents, row), payable: money(row.payableCents, row) })}</span>
                ) : null}
            </span>
        ),
    },
    { key: "status", label: copy.columns.status, width: "7rem", cell: (row) => <StatusLabel {...copy.statuses[row.status]} /> },
];

export default function InvoicesTable(props: Props) {
    const { rows, total, loading, failed, onRetry, sort, onSort, back, selection, hasMore, loadingMore, onLoadMore, empty } = props;

    return (
        <DataTable
            caption={copy.caption}
            count={total}
            columns={columns(back)}
            rows={rows}
            rowKey={(row) => row.id}
            rowLabel={(row) => row.number}
            rowSignature={(row) => `${row.status}-${row.version}`}
            sort={tableSort(sort)}
            onSortChange={(next) => onSort(invoiceSort(next))}
            selection={selection}
            loading={loading}
            failed={failed}
            onRetry={onRetry}
            empty={empty}
            footer={rows.length > 0 ? <Pagination mode="more" shown={rows.length} total={total} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={onLoadMore} /> : undefined}
        />
    );
}

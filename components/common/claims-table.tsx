"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import DataTable from "@/components/ui/data-table";
import Pagination from "@/components/ui/pagination";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { claimDay, partiesText, turnText } from "@/lib/claims/view";
import type { ClaimRowDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import type { TableColumn } from "@/lib/types";
import { RECORD_LINK } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";

interface Props {
    rows: readonly ClaimRowDto[];
    total: number | undefined;
    loading: boolean;
    failed: boolean;
    onRetry: () => void;
    hasMore: boolean;
    loadingMore: boolean;
    onLoadMore: () => void;
    tools: ReactNode;
    empty: ReactNode;
}

const copy = CLAIMS_COPY.list;

const COLUMNS: TableColumn<ClaimRowDto>[] = [
    {
        key: "claim",
        label: copy.columns.claim,
        rowHeader: true,
        width: "8.5rem",
        cell: (row) => (
            <Link href={appRoutes.claim(row.id)} className={RECORD_LINK}>
                {row.id}
            </Link>
        ),
    },
    { key: "type", label: copy.columns.type, width: "8rem", cell: (row) => CLAIMS_COPY.types[row.type] },
    { key: "load", label: copy.columns.load, width: "8.5rem", phone: "hidden", cell: (row) => <span className="text-text-secondary font-mono">{row.loadId}</span> },
    { key: "parties", label: copy.columns.parties, phone: "hidden", cell: (row) => <span className="text-text-secondary">{partiesText(row)}</span> },
    { key: "amount", label: copy.columns.amount, align: "end", width: "7.5rem", cell: (row) => <span className="tabular-nums">{formatMoney(row.amountCents, row.currency)}</span> },
    { key: "status", label: copy.columns.status, width: "9rem", cell: (row) => <StatusLabel label={CLAIMS_COPY.status[row.status]} tone={CLAIMS_COPY.tones[row.status]} /> },
    { key: "turn", label: copy.columns.turn, phone: "aside", cell: (row) => <span className={row.turn?.mine ? "text-signal-warning" : "text-text-secondary"}>{turnText(row)}</span> },
    { key: "filed", label: copy.columns.filed, width: "7.5rem", phone: "hidden", cell: (row) => claimDay(row.filedAt) },
];

export default function ClaimsTable({ rows, total, loading, failed, onRetry, hasMore, loadingMore, onLoadMore, tools, empty }: Props) {
    return (
        <DataTable
            caption={copy.caption}
            count={total}
            tools={tools}
            columns={COLUMNS}
            rows={rows}
            rowKey={(row) => row.id}
            rowLabel={(row) => row.id}
            rowSignature={(row) => `${row.status}-${row.updatedAt}`}
            loading={loading}
            failed={failed}
            onRetry={onRetry}
            empty={empty}
            footer={rows.length > 0 ? <Pagination mode="more" shown={rows.length} total={total} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={onLoadMore} /> : undefined}
        />
    );
}

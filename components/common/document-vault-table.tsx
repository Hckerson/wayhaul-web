"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Download, View } from "@carbon/icons-react";
import DataTable from "@/components/ui/data-table";
import IconButton from "@/components/ui/icon-button";
import Pagination from "@/components/ui/pagination";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import type { OrgDocumentDto } from "@/lib/contract/schemas";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { documentDay, typeName } from "@/lib/documents/view";
import type { TableColumn, TableSelection } from "@/lib/types";
import { RECORD_LINK } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    rows: readonly OrgDocumentDto[];
    total: number | undefined;
    loading: boolean;
    failed: boolean;
    onRetry: () => void;
    hasMore: boolean;
    loadingMore: boolean;
    onLoadMore: () => void;
    tools: ReactNode;
    empty: ReactNode;
    selection: TableSelection;
    downloading: string | null;
    onPreview: (documentId: string) => void;
    onDownload: (documentId: string) => void;
}

const copy = DOCUMENTS_COPY.vault;

const openCell = (row: OrgDocumentDto, { downloading, onPreview, onDownload }: Pick<Props, "downloading" | "onPreview" | "onDownload">) => {
    if (!row.canOpen) {
        return (
            <span className="flex flex-col items-end">
                <StatusLabel label={copy.restricted} tone="muted" />
                <span className="sr-only">{copy.restrictedWhy}</span>
            </span>
        );
    }
    if (row.scanStatus !== "clean") return <StatusLabel label={row.scanStatus === "pending" ? copy.scanning : copy.unavailable} tone={row.scanStatus === "pending" ? "live" : "muted"} pulse={row.scanStatus === "pending"} />;
    const name = typeName(row.type);
    return (
        <span className="flex items-center gap-1">
            <IconButton label={fillTemplate(copy.open, { name })} icon={View} size="sm" onPress={() => onPreview(row.id)} />
            <IconButton label={fillTemplate(copy.download, { name })} icon={Download} size="sm" pending={downloading === row.id} onPress={() => onDownload(row.id)} />
        </span>
    );
};

export default function DocumentVaultTable(props: Props) {
    const { rows, total, loading, failed, onRetry, hasMore, loadingMore, onLoadMore, tools, empty, selection } = props;
    const columns: TableColumn<OrgDocumentDto>[] = [
        {
            key: "document",
            label: copy.columns.document,
            rowHeader: true,
            cell: (row) => (
                <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-text">
                        {typeName(row.type)}
                        <span className="text-text-muted ml-2 text-xs tabular-nums">{fillTemplate(copy.version, { version: String(row.version) })}</span>
                        {row.current ? null : <span className="text-text-muted ml-2 text-xs">{copy.older}</span>}
                    </span>
                    <span className="text-text-muted truncate text-xs">{row.fileName}</span>
                </span>
            ),
        },
        {
            key: "load",
            label: copy.columns.load,
            width: "8.5rem",
            cell: (row) =>
                row.loadId ? (
                    <Link href={appRoutes.load(row.loadId)} className={RECORD_LINK}>
                        {row.loadId}
                    </Link>
                ) : (
                    <span className="text-text-secondary">{copy.company}</span>
                ),
        },
        { key: "party", label: copy.columns.party, width: "11rem", phone: "hidden", cell: (row) => <span className="text-text-secondary">{row.party?.name ?? "—"}</span> },
        {
            key: "uploaded",
            label: copy.columns.uploaded,
            width: "13rem",
            phone: "aside",
            cell: (row) => <span className="text-text-secondary text-xs">{fillTemplate(copy.uploadedBy, { date: documentDay(row.createdAt), name: row.uploadedByName })}</span>,
        },
        { key: "open", label: copy.columns.open, align: "end", width: "6.5rem", cell: (row) => openCell(row, props) },
    ];

    return (
        <DataTable
            caption={copy.caption}
            count={total}
            tools={tools}
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            rowLabel={(row) => `${typeName(row.type)} ${row.fileName}`}
            rowSignature={(row) => `${row.scanStatus}-${row.current}`}
            selection={selection}
            loading={loading}
            failed={failed}
            onRetry={onRetry}
            empty={empty}
            footer={rows.length > 0 ? <Pagination mode="more" shown={rows.length} total={total} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={onLoadMore} /> : undefined}
        />
    );
}

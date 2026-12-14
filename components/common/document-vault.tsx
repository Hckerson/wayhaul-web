"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download } from "@carbon/icons-react";
import DocumentBulkDialog from "@/components/common/document-bulk-dialog";
import DocumentPreview from "@/components/common/document-preview";
import DocumentVaultFilters from "@/components/common/document-vault-filters";
import DocumentVaultTable from "@/components/common/document-vault-table";
import Button from "@/components/ui/button";
import type { OrgDocumentDto } from "@/lib/contract/schemas";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { DOCUMENTS } from "@/lib/documents/constants";
import { documentsHref, filteredDocuments, NO_DOCUMENT_FILTERS, vaultQueryOf } from "@/lib/documents/filters";
import { useDocumentDownload } from "@/lib/hooks/use-documents";
import { useOrgDocuments } from "@/lib/hooks/use-org-documents";
import type { DocumentVaultFilters as Filters } from "@/lib/types";

interface Props {
    initialFilters: Filters;
    adjusted: boolean;
    exportId: string | null;
}

const copy = DOCUMENTS_COPY.vault;
const LOAD_SOURCE = { kind: "load" } as const;
const opens = (document: OrgDocumentDto) => document.canOpen && document.scanStatus === "clean";

export default function DocumentVault({ initialFilters, adjusted, exportId }: Props) {
    const router = useRouter();
    const [filters, setFilters] = useState(initialFilters);
    const [limit, setLimit] = useState<number>(DOCUMENTS.pageSize);
    const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
    const [bulk, setBulk] = useState<{ ids: readonly string[]; size: number; job: string | null } | null>(exportId ? { ids: [], size: 0, job: exportId } : null);
    const [previewing, setPreviewing] = useState<string | null>(null);
    const query = useOrgDocuments({ ...vaultQueryOf(filters), limit });
    const download = useDocumentDownload();
    const list = query.data;
    const rows = list?.items ?? [];
    const openable = rows.filter(opens);

    const apply = (next: Filters) => {
        setFilters(next);
        setLimit(DOCUMENTS.pageSize);
        setPicked(new Set());
        router.replace(documentsHref(next), { scroll: false });
    };

    const remember = (job: string | null) => router.replace(documentsHref(filters, job), { scroll: false });

    const startBulk = (keys: ReadonlySet<string>) => {
        const chosen = openable.filter((document) => keys.has(document.id));
        setBulk({ ids: chosen.map((document) => document.id), size: chosen.reduce((sum, document) => sum + document.sizeBytes, 0), job: null });
    };

    const empty = filteredDocuments(filters) ? (
        <div className="flex flex-col items-start gap-2">
            <p className="text-text-secondary text-sm">{copy.emptyFiltered}</p>
            <Button tone="ghost" size="sm" onPress={() => apply(NO_DOCUMENT_FILTERS)}>
                {copy.clear}
            </Button>
        </div>
    ) : (
        <p className="text-text-secondary max-w-prose text-sm text-pretty">{copy.emptyNone}</p>
    );

    return (
        <div className="flex flex-col gap-3">
            {adjusted ? (
                <p role="status" className="text-signal-warning text-xs">
                    {copy.adjusted}
                </p>
            ) : null}
            <DocumentVaultTable
                rows={rows}
                total={list?.total}
                loading={query.isPending || (query.isPlaceholderData && query.isFetching)}
                failed={query.isError && !list}
                onRetry={() => void query.refetch()}
                hasMore={Boolean(list?.nextCursor)}
                loadingMore={query.isFetching && !query.isPending}
                onLoadMore={() => setLimit(Math.min(limit + DOCUMENTS.pageSize, DOCUMENTS.bulkMax))}
                tools={<DocumentVaultFilters key={filters.load ?? ""} filters={filters} parties={list?.parties ?? []} onChange={apply} />}
                empty={empty}
                selection={{
                    keys: picked,
                    onChange: (keys) => setPicked(new Set(openable.filter((document) => keys.has(document.id)).map((document) => document.id))),
                    actions: (keys) => (
                        <Button tone="outline" size="sm" icon={Download} onPress={() => startBulk(keys)}>
                            {copy.downloadPicked.replace("{count}", String(keys.size))}
                        </Button>
                    ),
                }}
                downloading={download.isPending ? (download.variables ?? null) : null}
                onPreview={setPreviewing}
                onDownload={(documentId) => download.mutate(documentId, { onSuccess: ({ url }) => window.location.assign(url) })}
            />
            {previewing ? (
                <DocumentPreview
                    source={LOAD_SOURCE}
                    documents={openable}
                    start={Math.max(openable.findIndex((document) => document.id === previewing), 0)}
                    zone={Intl.DateTimeFormat().resolvedOptions().timeZone}
                    downloading={download.isPending}
                    onDownload={(documentId) => download.mutate(documentId, { onSuccess: ({ url }) => window.location.assign(url) })}
                    onClose={() => setPreviewing(null)}
                />
            ) : null}
            {bulk ? (
                <DocumentBulkDialog
                    documentIds={bulk.ids}
                    sizeBytes={bulk.size}
                    exportId={bulk.job}
                    onJob={remember}
                    onClose={() => {
                        setBulk(null);
                        remember(null);
                    }}
                />
            ) : null}
        </div>
    );
}

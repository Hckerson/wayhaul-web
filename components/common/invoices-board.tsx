"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import InvoiceBatchDialog from "@/components/common/invoice-batch-dialog";
import InvoicesBulkActions from "@/components/common/invoices-bulk-actions";
import InvoicesFilterPanel from "@/components/common/invoices-filter-panel";
import InvoicesTable from "@/components/common/invoices-table";
import InvoicesTools from "@/components/common/invoices-tools";
import PayablesPosition from "@/components/common/payables-position";
import ShipmentsChips from "@/components/common/shipments-chips";
import Button from "@/components/ui/button";
import { appliedInvoiceFilters, invoiceParams, invoicesCsv, invoiceSearch, narrowedBy, NO_INVOICE_FILTERS, withoutInvoiceFilter } from "@/lib/billing/invoice-list";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import { useDebouncedSearch } from "@/lib/hooks/use-debounced-search";
import { useInvoiceList } from "@/lib/hooks/use-invoice";
import { useLoadFacets } from "@/lib/hooks/use-load-facets";
import { useWide } from "@/lib/hooks/use-wide";
import { QUICK_FIND } from "@/lib/loads/constants";
import type { InvoiceListItemDto } from "@/lib/contract/schemas";
import type { InvoiceFilters, InvoiceParam } from "@/lib/types";
import { downloadText } from "@/lib/utils/download";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    initial: InvoiceFilters;
    canPay: boolean;
}

const { table, bulk } = INVOICES_COPY;

const CSV = "text/csv;charset=utf-8";

export default function InvoicesBoard({ initial, canPay }: Props) {
    const pathname = usePathname();
    const wide = useWide();
    const facets = useLoadFacets();
    const [filters, setFilters] = useState(initial);
    const { search, setSearch, debouncedSearch } = useDebouncedSearch(initial.load, QUICK_FIND.debounceMs);
    const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
    const [panel, setPanel] = useState({ open: false, key: 0 });
    const [paying, setPaying] = useState<{ open: boolean; key: number; invoices: readonly InvoiceListItemDto[] }>({ open: false, key: 0, invoices: [] });
    const applied: InvoiceFilters = { ...filters, load: debouncedSearch.trim().toUpperCase() };
    const list = useInvoiceList(invoiceParams(applied));
    const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
    const total = list.data?.pages[0]?.total;
    const chosen = rows.filter((row) => picked.has(row.id));
    const payableCents = chosen.reduce((sum, row) => sum + row.payableCents, 0);
    const back = `${pathname}${invoiceSearch(applied)}`;

    useEffect(() => {
        window.history.replaceState(null, "", back);
    }, [back]);

    const change = (next: Partial<InvoiceFilters>) => {
        setFilters((current) => ({ ...current, ...next }));
        setPicked(new Set());
    };
    const remove = (id: InvoiceParam) => {
        change(withoutInvoiceFilter(id));
        if (id === "load") setSearch("");
    };
    const clear = () => {
        change({ ...NO_INVOICE_FILTERS, sort: filters.sort });
        setSearch("");
    };

    const empty = narrowedBy(applied) ? (
        <span className="flex flex-col items-start gap-2">
            {table.filtered}
            <Button tone="link" size="inline" onPress={clear}>
                {table.clear}
            </Button>
        </span>
    ) : (
        table.empty
    );

    return (
        <div className="flex flex-col gap-4">
            <PayablesPosition onFilter={change} />
            <div className="flex flex-col gap-3">
                <InvoicesTools
                    filters={filters}
                    search={search}
                    onSearch={setSearch}
                    onChange={change}
                    more={Number(Boolean(filters.from || filters.to)) + Number(Boolean(filters.carrier))}
                    onMore={() => setPanel((current) => ({ open: true, key: current.key + 1 }))}
                />
                <ShipmentsChips applied={appliedInvoiceFilters(applied, facets.data?.carriers ?? [])} onRemove={remove} onClear={clear} />
                <InvoicesTable
                    rows={rows}
                    total={total}
                    loading={list.isPending || list.isPlaceholderData}
                    failed={list.isError}
                    onRetry={() => void list.refetch()}
                    sort={filters.sort}
                    onSort={(sort) => change({ sort })}
                    back={back}
                    selection={
                        wide && canPay
                            ? {
                                  keys: picked,
                                  onChange: setPicked,
                                  actions: () => (
                                      <InvoicesBulkActions
                                          payableCents={payableCents}
                                          onPay={() => setPaying((current) => ({ open: true, key: current.key + 1, invoices: chosen }))}
                                          onDownload={() => downloadText(bulk.fileName, invoicesCsv(chosen), CSV)}
                                      />
                                  ),
                              }
                            : undefined
                    }
                    hasMore={list.hasNextPage}
                    loadingMore={list.isFetchingNextPage}
                    onLoadMore={() => void list.fetchNextPage()}
                    empty={<span className="text-text-secondary text-xs">{empty}</span>}
                />
                {wide ? null : <p className="text-text-muted text-xs">{bulk.phone}</p>}
            </div>
            <InvoicesFilterPanel
                key={panel.key}
                isOpen={panel.open}
                onOpenChange={(open) => setPanel((current) => ({ ...current, open }))}
                filters={filters}
                carriers={facets.data?.carriers ?? []}
                wide={wide}
                onApply={change}
            />
            {paying.key > 0 ? (
                <InvoiceBatchDialog
                    key={paying.key}
                    isOpen={paying.open}
                    invoices={paying.invoices}
                    onClose={() => setPaying((current) => ({ ...current, open: false }))}
                    onPaid={() => setPicked(new Set())}
                />
            ) : null}
            <p role="status" className="sr-only">
                {total === undefined ? "" : pluralize(total, table.results)}
            </p>
        </div>
    );
}

"use client";
import { Filter } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import SearchField from "@/components/ui/search-field";
import SegmentedControl from "@/components/ui/segmented-control";
import Select from "@/components/ui/select";
import { INVOICE_DUE, INVOICE_STATUSES } from "@/lib/billing/constants";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import type { InvoiceFilters } from "@/lib/types";

interface Props {
    filters: InvoiceFilters;
    search: string;
    onSearch: (value: string) => void;
    onChange: (next: Partial<InvoiceFilters>) => void;
    more: number;
    onMore: () => void;
}

const { tools: copy } = INVOICES_COPY;
const ANY = "all" as const;
const STATUS_OPTIONS = [{ value: ANY, label: copy.anyStatus }, ...INVOICE_STATUSES.map((value) => ({ value, label: copy.statuses[value] }))];
const DUE_OPTIONS = [ANY, ...INVOICE_DUE].map((value) => ({ value, label: copy.dues[value] }));

export default function InvoicesTools({ filters, search, onSearch, onChange, more, onMore }: Props) {
    return (
        <div className="flex flex-wrap items-end gap-3">
            <SearchField label={copy.load} value={search} onChange={onSearch} placeholder={copy.loadPlaceholder} size="sm" />
            <Select
                label={copy.status}
                size="sm"
                options={STATUS_OPTIONS}
                value={filters.status ?? ANY}
                onChange={(value) => onChange({ status: INVOICE_STATUSES.find((status) => status === value) ?? null })}
            />
            <SegmentedControl label={copy.due} size="sm" options={DUE_OPTIONS} value={filters.due ?? ANY} onChange={(value) => onChange({ due: INVOICE_DUE.find((due) => due === value) ?? null })} />
            <Button tone="outline" size="sm" icon={Filter} onPress={onMore}>
                {more > 0 ? `${copy.more} · ${more}` : copy.more}
            </Button>
        </div>
    );
}

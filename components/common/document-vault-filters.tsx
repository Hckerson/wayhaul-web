"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import DateRangeField from "@/components/ui/date-range-field";
import SearchField from "@/components/ui/search-field";
import Select from "@/components/ui/select";
import type { DocumentPartyDto } from "@/lib/contract/schemas";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { VAULT_TYPES } from "@/lib/documents/constants";
import { filteredDocuments, NO_DOCUMENT_FILTERS } from "@/lib/documents/filters";
import { typeName } from "@/lib/documents/view";
import type { ChoiceOption, DocumentVaultFilters as Filters } from "@/lib/types";

interface Props {
    filters: Filters;
    parties: readonly DocumentPartyDto[];
    onChange: (next: Filters) => void;
}

const copy = DOCUMENTS_COPY.vault;
const ANY = "any";
const withAny = <T extends string>(options: ChoiceOption<T>[]): ChoiceOption<T | typeof ANY>[] => [{ value: ANY, label: copy.any }, ...options];
const TYPE_OPTIONS = withAny(VAULT_TYPES.map((value) => ({ value, label: typeName(value) })));

export default function DocumentVaultFilters({ filters, parties, onChange }: Props) {
    const [load, setLoad] = useState(filters.load ?? "");
    const set = (next: Partial<Filters>) => onChange({ ...filters, ...next });
    const partyOptions = withAny(parties.map((party) => ({ value: party.id, label: party.name })));

    return (
        <div role="group" aria-label={copy.filters} className="flex flex-wrap items-end gap-2">
            <Select label={copy.type} size="sm" options={TYPE_OPTIONS} value={filters.docType ?? ANY} onChange={(value) => set({ docType: value === ANY ? null : value })} className="w-44" />
            <SearchField
                label={copy.load}
                size="sm"
                value={load}
                placeholder={copy.loadPlaceholder}
                onChange={(value) => {
                    setLoad(value);
                    if (!value && filters.load) set({ load: null });
                }}
                onSubmit={(value) => set({ load: value.trim() || null })}
                className="w-36"
            />
            {parties.length > 0 ? (
                <Select label={copy.party} size="sm" options={partyOptions} value={filters.party ?? ANY} onChange={(value) => set({ party: value === ANY ? null : value })} className="w-44" />
            ) : null}
            <DateRangeField
                aria-label={copy.dates}
                size="sm"
                value={filters.from && filters.to ? { start: filters.from, end: filters.to } : null}
                onChange={(range) => set({ from: range?.start ?? null, to: range?.end ?? null })}
            />
            {filteredDocuments(filters) ? (
                <Button
                    tone="ghost"
                    size="sm"
                    onPress={() => {
                        setLoad("");
                        onChange(NO_DOCUMENT_FILTERS);
                    }}
                >
                    {copy.clear}
                </Button>
            ) : null}
        </div>
    );
}

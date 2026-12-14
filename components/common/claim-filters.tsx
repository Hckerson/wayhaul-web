"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import SearchField from "@/components/ui/search-field";
import Select from "@/components/ui/select";
import { CLAIM_TURNS } from "@/lib/claims/constants";
import { filtered, NO_CLAIM_FILTERS } from "@/lib/claims/filters";
import { CLAIM_STATUSES } from "@/lib/enums/claim-status";
import { CLAIM_TYPES } from "@/lib/enums/claim-type";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import type { ChoiceOption, ClaimFilters as Filters } from "@/lib/types";

interface Props {
    filters: Filters;
    showTurn: boolean;
    onChange: (next: Filters) => void;
}

const copy = CLAIMS_COPY.list;
const ANY = "any";
const withAny = <T extends string>(options: ChoiceOption<T>[]): ChoiceOption<T | typeof ANY>[] => [{ value: ANY, label: copy.any }, ...options];
const STATUS_OPTIONS = withAny(CLAIM_STATUSES.map((value) => ({ value, label: CLAIMS_COPY.status[value] })));
const TYPE_OPTIONS = withAny(CLAIM_TYPES.map((value) => ({ value, label: CLAIMS_COPY.types[value] })));
const TURN_OPTIONS = withAny(CLAIM_TURNS.map((value) => ({ value, label: copy.turns[value] })));

export default function ClaimFilters({ filters, showTurn, onChange }: Props) {
    const [load, setLoad] = useState(filters.load ?? "");
    const set = (next: Partial<Filters>) => onChange({ ...filters, ...next });

    return (
        <div role="group" aria-label={copy.filters} className="flex flex-wrap items-end gap-2">
            <Select label={copy.status} size="sm" options={STATUS_OPTIONS} value={filters.status ?? ANY} onChange={(value) => set({ status: value === ANY ? null : value })} className="w-40" />
            <Select label={copy.type} size="sm" options={TYPE_OPTIONS} value={filters.type ?? ANY} onChange={(value) => set({ type: value === ANY ? null : value })} className="w-40" />
            {showTurn ? <Select label={copy.turn} size="sm" options={TURN_OPTIONS} value={filters.turn ?? ANY} onChange={(value) => set({ turn: value === ANY ? null : value })} className="w-32" /> : null}
            <SearchField label={copy.load} size="sm" value={load} placeholder={copy.loadPlaceholder} onChange={(value) => {
                    setLoad(value);
                    if (!value && filters.load) set({ load: null });
                }} onSubmit={(value) => set({ load: value.trim() || null })} className="w-40" />
            {filtered(filters) ? (
                <Button
                    tone="ghost"
                    size="sm"
                    onPress={() => {
                        setLoad("");
                        onChange(NO_CLAIM_FILTERS);
                    }}
                >
                    {copy.clear}
                </Button>
            ) : null}
        </div>
    );
}

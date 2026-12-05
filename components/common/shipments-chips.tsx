"use client";
import Button from "@/components/ui/button";
import FilterChip from "@/components/ui/filter-chip";
import { SHIPMENTS_COPY } from "@/lib/data/loads/shipments";
import type { AppliedFilter } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props<T extends string> {
    applied: readonly AppliedFilter<T>[];
    onRemove: (id: T) => void;
    onClear: () => void;
}

export default function ShipmentsChips<T extends string>({ applied, onRemove, onClear }: Props<T>) {
    if (applied.length === 0) return null;

    return (
        <div role="group" aria-label={SHIPMENTS_COPY.applied} className="flex flex-wrap items-center gap-1.5">
            {applied.map((filter) => (
                <FilterChip key={filter.id} label={filter.label} removeLabel={fillTemplate(SHIPMENTS_COPY.remove, { label: filter.label })} onRemove={() => onRemove(filter.id)} />
            ))}
            <Button tone="link" size="inline" onPress={onClear} className="ml-1">
                {SHIPMENTS_COPY.clearAll}
            </Button>
        </div>
    );
}

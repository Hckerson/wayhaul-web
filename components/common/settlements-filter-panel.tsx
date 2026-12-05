"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Combobox from "@/components/ui/combobox";
import DateRangeField from "@/components/ui/date-range-field";
import Drawer from "@/components/ui/drawer";
import Field from "@/components/ui/field";
import SegmentedControl from "@/components/ui/segmented-control";
import type { PartyDto } from "@/lib/contract/schemas";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { SETTLEMENT_DATE_FIELDS } from "@/lib/settlements/constants";
import { SETTLEMENT_PANEL_CLEARED } from "@/lib/settlements/search";
import type { SettlementFilters } from "@/lib/types";

interface Props {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    filters: SettlementFilters;
    shippers?: readonly PartyDto[];
    wide: boolean;
    onApply: (next: Partial<SettlementFilters>) => void;
}

const copy = SETTLEMENTS_COPY;
const FIELDS = SETTLEMENT_DATE_FIELDS.map((value) => ({ value, label: copy.dates.field[value] }));

export default function SettlementsFilterPanel({ isOpen, onOpenChange, filters, shippers, wide, onApply }: Props) {
    const [draft, setDraft] = useState(filters);
    const set = (next: Partial<SettlementFilters>) => {
        setDraft((current) => ({ ...current, ...next }));
        if (wide) onApply(next);
    };
    const apply = () => {
        const { from, to, dateField, shipper } = draft;
        onApply({ from, to, dateField, shipper });
        onOpenChange(false);
    };

    const footer = (
        <div className="flex items-center justify-between gap-2">
            <Button tone="ghost" size="sm" onPress={() => set(SETTLEMENT_PANEL_CLEARED)}>
                {copy.clear}
            </Button>
            <Button size="sm" onPress={wide ? () => onOpenChange(false) : apply}>
                {wide ? copy.done : copy.apply}
            </Button>
        </div>
    );

    return (
        <Drawer isOpen={isOpen} onOpenChange={onOpenChange} title={copy.more} side="right" width="md" footer={footer}>
            <div className="flex flex-col gap-4 p-4">
                <Field
                    id="settlements-dates"
                    label={copy.dates.label}
                    aside={<SegmentedControl label={copy.dates.applies} options={FIELDS} value={draft.dateField} onChange={(dateField) => set({ dateField })} size="sm" />}
                >
                    {(control) => (
                        <DateRangeField
                            {...control}
                            value={draft.from && draft.to ? { start: draft.from, end: draft.to } : null}
                            onChange={(range) => set({ from: range?.start ?? null, to: range?.end ?? null })}
                        />
                    )}
                </Field>
                <Field id="settlements-shipper" label={copy.shipper.label}>
                    {(control) => (
                        <Combobox
                            {...control}
                            options={(shippers ?? []).map(({ id, name }) => ({ value: id, label: name }))}
                            value={draft.shipper}
                            onChange={(shipper) => set({ shipper })}
                            placeholder={copy.shipper.placeholder}
                            loading={!shippers}
                        />
                    )}
                </Field>
            </div>
        </Drawer>
    );
}

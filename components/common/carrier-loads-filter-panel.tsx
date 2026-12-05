"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Combobox from "@/components/ui/combobox";
import DateRangeField from "@/components/ui/date-range-field";
import Drawer from "@/components/ui/drawer";
import Field from "@/components/ui/field";
import SegmentedControl from "@/components/ui/segmented-control";
import Switch from "@/components/ui/switch";
import { CARRIER_PANEL_CLEARED } from "@/lib/carrier/loads";
import type { LoadFacetsDto, PartyDto } from "@/lib/contract/schemas";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { LOAD_DATE_FIELDS } from "@/lib/loads/shipments";
import type { CarrierLoadFilters } from "@/lib/types";

interface Props {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    filters: CarrierLoadFilters;
    facets?: LoadFacetsDto;
    wide: boolean;
    onApply: (next: Partial<CarrierLoadFilters>) => void;
}

const copy = CARRIER_LOADS_COPY;
const FIELDS = LOAD_DATE_FIELDS.map((value) => ({ value, label: copy.dates.field[value] }));
const options = (parties: readonly PartyDto[] = []) => parties.map(({ id, name }) => ({ value: id, label: name }));

export default function CarrierLoadsFilterPanel({ isOpen, onOpenChange, filters, facets, wide, onApply }: Props) {
    const [draft, setDraft] = useState(filters);
    const set = (next: Partial<CarrierLoadFilters>) => {
        setDraft((current) => ({ ...current, ...next }));
        if (wide) onApply(next);
    };
    const apply = () => {
        const { from, to, dateField, shipper, driver, exceptions } = draft;
        onApply({ from, to, dateField, shipper, driver, exceptions });
        onOpenChange(false);
    };

    const footer = (
        <div className="flex items-center justify-between gap-2">
            <Button tone="ghost" size="sm" onPress={() => set(CARRIER_PANEL_CLEARED)}>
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
                    id="carrier-loads-dates"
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
                <Field id="carrier-loads-shipper" label={copy.shipper.label}>
                    {(control) => (
                        <Combobox {...control} options={options(facets?.shippers)} value={draft.shipper} onChange={(shipper) => set({ shipper })} placeholder={copy.shipper.placeholder} loading={!facets} />
                    )}
                </Field>
                <Field id="carrier-loads-driver" label={copy.driver.label}>
                    {(control) => (
                        <Combobox {...control} options={options(facets?.drivers)} value={draft.driver} onChange={(driver) => set({ driver })} placeholder={copy.driver.placeholder} loading={!facets} />
                    )}
                </Field>
                <div className="flex flex-col gap-1.5">
                    <Switch label={copy.exceptionsOnly} isSelected={draft.exceptions} onChange={(exceptions) => set({ exceptions })} size="sm" />
                    <p className="text-text-muted text-xs">{copy.exceptionsHint}</p>
                </div>
            </div>
        </Drawer>
    );
}

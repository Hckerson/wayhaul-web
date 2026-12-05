"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import DateRangeField from "@/components/ui/date-range-field";
import Drawer from "@/components/ui/drawer";
import Field from "@/components/ui/field";
import SegmentedControl from "@/components/ui/segmented-control";
import Select from "@/components/ui/select";
import { INVOICE_DATE_FIELDS } from "@/lib/billing/constants";
import type { LoadFacetsDto } from "@/lib/contract/schemas";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import type { InvoiceFilters } from "@/lib/types";

interface Props {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    filters: InvoiceFilters;
    carriers: LoadFacetsDto["carriers"];
    wide: boolean;
    onApply: (next: Partial<InvoiceFilters>) => void;
}

const { panel: copy } = INVOICES_COPY;
const ANY = "all";
const FIELD_OPTIONS = INVOICE_DATE_FIELDS.map((value) => ({ value, label: copy.dateFields[value] }));

export default function InvoicesFilterPanel({ isOpen, onOpenChange, filters, carriers, wide, onApply }: Props) {
    const [draft, setDraft] = useState({ from: filters.from, to: filters.to, dateField: filters.dateField, carrier: filters.carrier });
    const carrierOptions = [{ value: ANY, label: copy.anyCarrier }, ...carriers.map((carrier) => ({ value: carrier.id, label: carrier.name }))];

    const apply = () => {
        onApply(draft);
        onOpenChange(false);
    };

    return (
        <Drawer
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            title={copy.title}
            side={wide ? "right" : "bottom"}
            width="md"
            footer={
                <div className="flex flex-wrap justify-end gap-2">
                    <Button tone="ghost" onPress={() => setDraft({ from: null, to: null, dateField: "due", carrier: null })}>
                        {copy.reset}
                    </Button>
                    <Button tone="ink" onPress={apply}>
                        {copy.apply}
                    </Button>
                </div>
            }
        >
            <div className="flex flex-col gap-4">
                <SegmentedControl label={copy.dateField} options={FIELD_OPTIONS} value={draft.dateField} onChange={(dateField) => setDraft((current) => ({ ...current, dateField }))} />
                <Field id="invoices-dates" label={copy.dates}>
                    {(control) => (
                        <DateRangeField
                            {...control}
                            value={draft.from && draft.to ? { start: draft.from, end: draft.to } : null}
                            onChange={(range) => setDraft((current) => ({ ...current, from: range?.start ?? null, to: range?.end ?? null }))}
                        />
                    )}
                </Field>
                <Field id="invoices-carrier" label={copy.carrier}>
                    {(control) => (
                        <Select
                            {...control}
                            options={carrierOptions}
                            value={draft.carrier ?? ANY}
                            onChange={(value) => setDraft((current) => ({ ...current, carrier: value === ANY ? null : value }))}
                        />
                    )}
                </Field>
            </div>
        </Drawer>
    );
}

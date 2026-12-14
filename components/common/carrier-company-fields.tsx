"use client";
import { useState } from "react";
import CheckboxSet from "@/components/common/checkbox-set";
import { Add, Close } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import FieldError from "@/components/ui/field-error";
import IconButton from "@/components/ui/icon-button";
import Input from "@/components/ui/input";
import { CARRIER_ONBOARDING, CARRIER_REGIONS } from "@/lib/carrier-onboarding/constants";
import { carrierFieldId } from "@/lib/carrier-onboarding/view";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import { COMPANY_COPY } from "@/lib/data/onboarding/step-copy";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import type { CarrierCompanyField, CarrierCompanyForm } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    form: CarrierCompanyForm;
    errorFor: (field: CarrierCompanyField) => string | undefined;
    onChange: (form: CarrierCompanyForm, field: CarrierCompanyField) => void;
}

const copy = CARRIER_COPY.company;
const id = (field: CarrierCompanyField) => carrierFieldId("company", field);
const legendOf = (legend: string, count: number) => `${legend} · ${fillTemplate(copy.selected, { count: String(count) })}`;
const toggled = <T extends string>(list: readonly T[], value: T, on: boolean) => (on ? [...list, value] : list.filter((item) => item !== value));

export default function CarrierCompanyFields({ form, errorFor, onChange }: Props) {
    const [lane, setLane] = useState("");
    const addLane = () => {
        const next = lane.trim();
        if (!next || form.lanes.includes(next) || form.lanes.length >= CARRIER_ONBOARDING.maxLanes) return;
        onChange({ ...form, lanes: [...form.lanes, next] }, "lanes");
        setLane("");
    };

    return (
        <>
            <CheckboxSet
                id={id("equipment")}
                legend={legendOf(copy.equipment, form.equipment.length)}
                options={EQUIPMENT_TYPES.map((value) => ({ value, label: COMPANY_COPY.equipmentNames[value] }))}
                chosen={form.equipment}
                error={errorFor("equipment")}
                onToggle={(value, on) => onChange({ ...form, equipment: toggled(form.equipment, value, on) }, "equipment")}
            />
            <CheckboxSet
                id={id("regions")}
                legend={legendOf(copy.regions, form.regions.length)}
                options={CARRIER_REGIONS.map((value) => ({ value, label: CARRIER_COPY.regions[value] }))}
                chosen={form.regions}
                error={errorFor("regions")}
                onToggle={(value, on) => onChange({ ...form, regions: toggled(form.regions, value, on) }, "regions")}
            />
            <section aria-labelledby={id("lanes")} className="flex flex-col gap-2">
                <h3 id={id("lanes")} className="haulr-label text-text-muted">
                    {copy.lanes}
                </h3>
                <p className="text-text-muted text-xs">{copy.lanesHint}</p>
                {form.lanes.length ? (
                    <ul aria-labelledby={id("lanes")} className="border-border flex flex-col border-t text-xs">
                        {form.lanes.map((item) => (
                            <li key={item} className="border-border flex items-center justify-between gap-3 border-b py-1.5">
                                <span className="text-text">{item}</span>
                                <IconButton
                                    icon={Close}
                                    size="sm"
                                    tone="ghost"
                                    label={fillTemplate(copy.removeLane, { lane: item })}
                                    onPress={() => onChange({ ...form, lanes: form.lanes.filter((known) => known !== item) }, "lanes")}
                                />
                            </li>
                        ))}
                    </ul>
                ) : null}
                <div className="flex flex-wrap items-end gap-2">
                    <label className="flex min-w-60 flex-1 flex-col gap-1 text-xs">
                        <span className="text-text-secondary">{copy.lane}</span>
                        <Input
                            value={lane}
                            onChange={(event) => setLane(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key !== "Enter") return;
                                event.preventDefault();
                                addLane();
                            }}
                        />
                    </label>
                    <Button tone="outline" size="sm" icon={Add} onPress={addLane}>
                        {copy.addLane}
                    </Button>
                </div>
                {errorFor("lanes") ? <FieldError id={id("lanes")} message={errorFor("lanes") ?? ""} /> : null}
            </section>
        </>
    );
}

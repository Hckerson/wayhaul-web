"use client";
import Checkbox from "@/components/ui/checkbox";
import Field from "@/components/ui/field";
import FieldError from "@/components/ui/field-error";
import Input from "@/components/ui/input";
import RadioGroup from "@/components/ui/radio-group";
import TextArea from "@/components/ui/text-area";
import type { ShipperCompanyDto } from "@/lib/contract/schemas";
import { VOLUME_LABELS } from "@/lib/data/onboarding/copy";
import { COMPANY_COPY } from "@/lib/data/onboarding/step-copy";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import { VOLUME_BANDS } from "@/lib/onboarding/constants";
import { stepFieldId } from "@/lib/onboarding/view";
import type { CompanyField, CompanyForm } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    form: CompanyForm;
    taxIdLast4: string | null;
    errorFor: (field: CompanyField) => string | undefined;
    onText: (field: Exclude<CompanyField, "volumeBand" | "equipment">, value: string) => void;
    onVolume: (value: CompanyForm["volumeBand"]) => void;
    onEquipment: (equipment: ShipperCompanyDto["equipment"]) => void;
}

const copy = COMPANY_COPY;
const id = (field: CompanyField) => stepFieldId("company", field);
const VOLUME_OPTIONS = VOLUME_BANDS.map((value) => ({
    value,
    label: VOLUME_LABELS[value],
}));

export default function OnboardingCompanyFields({ form, taxIdLast4, errorFor, onText, onVolume, onEquipment }: Props) {
    const text = (
        field: Exclude<CompanyField, "volumeBand" | "equipment" | "lanes">,
        label: string,
        extra: {
            hint?: string;
            autoComplete?: string;
            inputMode?: "numeric";
        } = {},
    ) => (
        <Field id={id(field)} label={label} hint={extra.hint} error={errorFor(field)}>
            {(control) => <Input {...control} value={form[field]} autoComplete={extra.autoComplete} inputMode={extra.inputMode} onChange={(event) => onText(field, event.target.value)} />}
        </Field>
    );
    const toggle = (type: ShipperCompanyDto["equipment"][number], on: boolean) => onEquipment(on ? [...form.equipment, type] : form.equipment.filter((item) => item !== type));

    return (
        <>
            {text("legalName", copy.legalName, {
                autoComplete: "organization",
            })}
            <div className="grid gap-4 sm:grid-cols-2">
                {text("line1", copy.line1, { autoComplete: "address-line1" })}
                {text("city", copy.city, { autoComplete: "address-level2" })}
                {text("region", copy.region, {
                    hint: copy.regionHint,
                    autoComplete: "address-level1",
                })}
                {text("postalCode", copy.postalCode, {
                    autoComplete: "postal-code",
                    inputMode: "numeric",
                })}
            </div>
            {text("taxId", copy.taxId, {
                hint: taxIdLast4 ? `${copy.taxIdHint} ${fillTemplate(copy.taxIdSaved, { last4: taxIdLast4 })}` : copy.taxIdHint,
                autoComplete: "off",
                inputMode: "numeric",
            })}
            <Field id={id("lanes")} label={copy.lanes} hint={copy.lanesHint} error={errorFor("lanes")}>
                {(control) => <TextArea {...control} rows={3} value={form.lanes} onChange={(event) => onText("lanes", event.target.value)} />}
            </Field>
            <RadioGroup id={id("volumeBand")} legend={copy.volume} options={VOLUME_OPTIONS} value={form.volumeBand || null} onChange={onVolume} columns={2} error={errorFor("volumeBand")} />
            <fieldset id={id("equipment")} tabIndex={-1} className="flex flex-col gap-2 outline-none">
                <legend className="haulr-label text-text-muted mb-2">{copy.equipment}</legend>
                <div className="flex flex-wrap gap-4">
                    {EQUIPMENT_TYPES.map((type) => (
                        <Checkbox key={type} isSelected={form.equipment.includes(type)} onChange={(on) => toggle(type, on)} invalid={Boolean(errorFor("equipment"))}>
                            {copy.equipmentNames[type]}
                        </Checkbox>
                    ))}
                </div>
                {errorFor("equipment") ? <FieldError id={id("equipment")} message={errorFor("equipment") ?? ""} /> : null}
            </fieldset>
        </>
    );
}

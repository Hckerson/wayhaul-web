"use client";
import { useId } from "react";
import CheckboxSet from "@/components/common/checkbox-set";
import Field from "@/components/ui/field";
import RadioGroup from "@/components/ui/radio-group";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import { REASONS_BY_DECISION, REQUESTABLE, VETTING } from "@/lib/compliance/constants";
import { needsConditional, type DecisionProblems } from "@/lib/compliance/decision";
import type { CarrierVettingDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { DECISION_COPY } from "@/lib/data/compliance/decision-copy";
import type { VettingDecisionForm } from "@/lib/types";

interface Props {
    vetting: CarrierVettingDto;
    form: VettingDecisionForm;
    problems: DecisionProblems;
    isDisabled: boolean;
    onChange: (patch: Partial<VettingDecisionForm>) => void;
}

const copy = DECISION_COPY;

export default function VettingDecisionFields({ vetting, form, problems, isDisabled, onChange }: Props) {
    const baseId = useId();
    const block = vetting.approvalBlock;
    const decisions = vetting.decisions.map((value) => ({
        value,
        label: copy.decisions[value].label,
        detail: copy.decisions[value].detail,
        disabledReason: value === "approve" && block ? copy.blocked[block] : undefined,
    }));
    const reasons = form.decision ? REASONS_BY_DECISION[form.decision].map((value) => ({ value, label: copy.reasons[value] })) : [];
    const requestable = REQUESTABLE.map((value) => ({ value, label: VETTING_COPY.items[value] }));

    return (
        <div className="flex flex-col gap-4">
            <RadioGroup legend={copy.decision} options={decisions} value={form.decision} error={problems.decision} isDisabled={isDisabled} onChange={(decision) => onChange({ decision, reasonCode: null })} />
            <Field id={`${baseId}-reason`} label={copy.reason} error={problems.reasonCode}>
                {(control) => (
                    <Select {...control} options={reasons} value={form.reasonCode} placeholder={copy.reasonPlaceholder} isDisabled={isDisabled || !form.decision} onChange={(reasonCode) => onChange({ reasonCode })} />
                )}
            </Field>
            {form.decision === "requestInfo" ? (
                <CheckboxSet
                    id={`${baseId}-requested`}
                    legend={copy.requested}
                    options={requestable}
                    chosen={form.requested}
                    error={problems.requested}
                    onToggle={(key, on) => onChange({ requested: on ? [...form.requested, key] : form.requested.filter((item) => item !== key) })}
                />
            ) : null}
            {needsConditional(form, vetting) ? (
                <Field id={`${baseId}-conditional`} label={copy.conditional} error={problems.conditionalReason}>
                    {(control) => <TextArea {...control} value={form.conditionalReason} maxLength={VETTING.noteMax} disabled={isDisabled} onChange={(event) => onChange({ conditionalReason: event.target.value })} />}
                </Field>
            ) : null}
            <Field id={`${baseId}-note`} label={copy.note} error={problems.note}>
                {(control) => <TextArea {...control} value={form.note} maxLength={VETTING.noteMax} placeholder={copy.notePlaceholder} disabled={isDisabled} onChange={(event) => onChange({ note: event.target.value })} />}
            </Field>
        </div>
    );
}

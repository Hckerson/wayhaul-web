"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import DateRangeField from "@/components/ui/date-range-field";
import SearchField from "@/components/ui/search-field";
import Select from "@/components/ui/select";
import { auditFiltered, NO_AUDIT_FILTERS, type AuditFilterValues } from "@/lib/audit/filters";
import { humanise } from "@/lib/audit/view";
import { AUDIT_COPY } from "@/lib/data/audit/copy";
import { AUDIT_ACTIONS } from "@/lib/enums/audit-action";
import { AUDIT_ACTOR_TYPES } from "@/lib/enums/audit-actor-type";
import type { ChoiceOption } from "@/lib/types";

interface Props {
    values: AuditFilterValues;
    actors: readonly ChoiceOption<string>[];
    targetTypes: readonly string[];
    onChange: (next: AuditFilterValues) => void;
}

const copy = AUDIT_COPY.list;
const ANY = "any";
const withAny = (options: readonly ChoiceOption<string>[]): ChoiceOption<string>[] => [{ value: ANY, label: copy.any }, ...options];
const ACTION_OPTIONS = withAny(AUDIT_ACTIONS.map((value) => ({ value, label: humanise(value) })));
const TYPE_OPTIONS = withAny(AUDIT_ACTOR_TYPES.map((value) => ({ value, label: AUDIT_COPY.actorTypes[value] })));

export default function AuditFilters({ values, actors, targetTypes, onChange }: Props) {
    const [target, setTarget] = useState(values.targetId ?? "");
    const set = (next: Partial<AuditFilterValues>) => onChange({ ...values, ...next });
    const pick = (value: string) => (value === ANY ? null : value);

    return (
        <div role="group" aria-label={copy.filters} className="flex flex-wrap items-end gap-2">
            <Select label={copy.actor} size="sm" options={withAny(actors)} value={values.actor ?? ANY} onChange={(value) => set({ actor: pick(value) })} className="w-44" />
            <Select label={copy.actorType} size="sm" options={TYPE_OPTIONS} value={values.actorType ?? ANY} onChange={(value) => set({ actorType: pick(value) })} className="w-36" />
            <Select label={copy.action} size="sm" options={ACTION_OPTIONS} value={values.action ?? ANY} onChange={(value) => set({ action: pick(value) })} className="w-52" />
            <Select
                label={copy.targetType}
                size="sm"
                options={withAny(targetTypes.map((value) => ({ value, label: humanise(value) })))}
                value={values.targetType ?? ANY}
                onChange={(value) => set({ targetType: pick(value) })}
                className="w-40"
            />
            <SearchField
                label={copy.targetId}
                size="sm"
                value={target}
                placeholder={copy.targetPlaceholder}
                onChange={(value) => {
                    setTarget(value);
                    if (!value && values.targetId) set({ targetId: null });
                }}
                onSubmit={(value) => set({ targetId: value.trim() || null })}
                className="w-36"
            />
            <DateRangeField
                aria-label={copy.dates}
                size="sm"
                value={values.from && values.to ? { start: values.from, end: values.to } : null}
                onChange={(range) => set({ from: range?.start ?? null, to: range?.end ?? null })}
            />
            {auditFiltered(values) ? (
                <Button
                    tone="ghost"
                    size="sm"
                    onPress={() => {
                        setTarget("");
                        onChange(NO_AUDIT_FILTERS);
                    }}
                >
                    {copy.clear}
                </Button>
            ) : null}
        </div>
    );
}

"use client";
import Select from "@/components/ui/select";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { EXCEPTION_SEVERITIES } from "@/lib/enums/exception-severity";
import { EXCEPTION_TYPES } from "@/lib/enums/exception-type";
import { EXCEPTION_AGES, EXCEPTION_OWNERS } from "@/lib/ops/constants";
import type { ExceptionFilters as Filters } from "@/lib/types";

interface Props {
    filters: Filters;
    onChange: (filters: Filters) => void;
}

const { queue: copy, all } = EXCEPTION_COPY;
const pick = <T extends string>(value: string, allowed: readonly T[]) => allowed.find((candidate) => candidate === value) ?? null;

const TYPE_OPTIONS = [{ value: all, label: copy.allTypes }, ...EXCEPTION_TYPES.map((value) => ({ value, label: EXCEPTION_COPY.types[value] }))];
const SEVERITY_OPTIONS = [{ value: all, label: copy.allSeverities }, ...EXCEPTION_SEVERITIES.map((value) => ({ value, label: EXCEPTION_COPY.severities[value].label }))];
const OWNER_OPTIONS = [{ value: all, label: copy.owners.all }, ...EXCEPTION_OWNERS.map((value) => ({ value, label: copy.owners[value] }))];
const AGE_OPTIONS = [{ value: all, label: copy.ages.all }, ...EXCEPTION_AGES.map((value) => ({ value, label: copy.ages[value] }))];

export default function ExceptionFilters({ filters, onChange }: Props) {
    return (
        <div role="group" aria-label={copy.label} className="grid grid-cols-2 gap-2">
            <Select label={copy.type} size="sm" options={TYPE_OPTIONS} value={filters.type ?? all} onChange={(value) => onChange({ ...filters, type: pick(value, EXCEPTION_TYPES) })} />
            <Select label={copy.severity} size="sm" options={SEVERITY_OPTIONS} value={filters.severity ?? all} onChange={(value) => onChange({ ...filters, severity: pick(value, EXCEPTION_SEVERITIES) })} />
            <Select label={copy.owner} size="sm" options={OWNER_OPTIONS} value={filters.owner ?? all} onChange={(value) => onChange({ ...filters, owner: pick(value, EXCEPTION_OWNERS) })} />
            <Select label={copy.age} size="sm" options={AGE_OPTIONS} value={filters.age ?? all} onChange={(value) => onChange({ ...filters, age: pick(value, EXCEPTION_AGES) })} />
        </div>
    );
}

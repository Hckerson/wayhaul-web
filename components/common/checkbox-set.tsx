"use client";
import Checkbox from "@/components/ui/checkbox";
import FieldError from "@/components/ui/field-error";

interface Props<T extends string> {
    id: string;
    legend: string;
    options: readonly { value: T; label: string }[];
    chosen: readonly T[];
    error?: string;
    onToggle: (value: T, on: boolean) => void;
}

export default function CheckboxSet<T extends string>({ id, legend, options, chosen, error, onToggle }: Props<T>) {
    return (
        <fieldset id={id} tabIndex={-1} className="flex flex-col gap-2 outline-none">
            <legend className="haulr-label text-text-muted mb-2">{legend}</legend>
            <div className="flex flex-wrap gap-4">
                {options.map(({ value, label }) => (
                    <Checkbox key={value} isSelected={chosen.includes(value)} onChange={(on) => onToggle(value, on)} invalid={Boolean(error)}>
                        {label}
                    </Checkbox>
                ))}
            </div>
            {error ? <FieldError id={id} message={error} /> : null}
        </fieldset>
    );
}

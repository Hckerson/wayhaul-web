"use client";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Panel from "@/components/ui/panel";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import { EXCEPTION_ACTION_COPY } from "@/lib/data/ops/exception-action-copy";
import { LOAD_REASON_MAX } from "@/lib/loads/constants";
import { EXCEPTION_REASONS } from "@/lib/ops/constants";
import type { ExceptionReason } from "@/lib/types";

interface Props {
    fieldId: string;
    pending: boolean;
    problem: string | null;
    onResolve: (reason: ExceptionReason, note: string) => void;
}

const { resolve: copy } = EXCEPTION_ACTION_COPY;
const REASON_OPTIONS = EXCEPTION_REASONS.map((value) => ({ value, label: copy.reasons[value] }));

export default function ExceptionResolve({ fieldId, pending, problem, onResolve }: Props) {
    const noteId = useId();
    const [reason, setReason] = useState<ExceptionReason | null>(null);
    const [note, setNote] = useState("");
    const [checked, setChecked] = useState(false);

    const submit = () => {
        setChecked(true);
        if (reason) onResolve(reason, note);
    };

    return (
        <Panel label={copy.label}>
            <Select id={fieldId} label={copy.reason} placeholder={copy.reasonPlaceholder} options={REASON_OPTIONS} value={reason} onChange={setReason} invalid={checked && !reason} />
            {checked && !reason ? <p className="text-error text-xs">{copy.reasonMissing}</p> : null}
            <Field id={noteId} label={copy.note}>
                {(control) => <TextArea {...control} rows={2} value={note} maxLength={LOAD_REASON_MAX} onChange={(event) => setNote(event.target.value)} />}
            </Field>
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <Button tone="ink" size="wide" pending={pending} pendingLabel={copy.resolving} onPress={submit}>
                {copy.submit}
            </Button>
        </Panel>
    );
}

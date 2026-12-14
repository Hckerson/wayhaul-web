"use client";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import StatusLabel from "@/components/ui/status-label";
import TextArea from "@/components/ui/text-area";
import { VETTING } from "@/lib/compliance/constants";
import { vettingTime } from "@/lib/compliance/view";
import type { VettingSignalDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { useVettingDecision } from "@/lib/hooks/use-compliance";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    carrierId: string;
    signal: VettingSignalDto;
}

const copy = VETTING_COPY.signals;
const TONES = { low: "muted", medium: "warning", high: "danger" } as const;

export default function VettingSignal({ carrierId, signal }: Props) {
    const fieldId = useId();
    const { review, reload } = useVettingDecision(carrierId);
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState("");
    const [problem, setProblem] = useState<string | undefined>();
    const failure = review.isError ? failureFrom(review.error) : null;

    const save = () => {
        if (!note.trim()) return setProblem(copy.noteMissing);
        setProblem(undefined);
        review.mutate(
            { signalId: signal.id, input: { version: signal.version, note: note.trim() } },
            {
                onSuccess: () => setOpen(false),
                onError: (error) => {
                    if (failureFrom(error)?.errorClass === "precondition") void reload();
                },
            },
        );
    };

    return (
        <li className="border-border flex flex-col gap-1.5 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-text text-sm">{signal.title}</h3>
                <StatusLabel label={copy.severity[signal.severity]} tone={TONES[signal.severity]} />
                <span className="text-text-muted text-xs">{signal.restricted ? `${copy.kinds[signal.kind]} · ${copy.restricted}` : copy.kinds[signal.kind]}</span>
            </div>
            <p className="text-text-secondary text-xs text-pretty">{signal.explanation}</p>
            <p aria-live="polite" className="text-text text-xs empty:hidden">
                {signal.reviewed ? fillTemplate(copy.reviewed, { name: signal.reviewed.byName, date: vettingTime(signal.reviewed.at), note: signal.reviewed.note }) : ""}
            </p>
            {failure ? <p className="text-error text-xs">{errorMessage(failure)}</p> : null}
            {signal.reviewed ? null : open ? (
                <div className="flex flex-col gap-2">
                    <Field id={fieldId} label={copy.note} error={problem}>
                        {(control) => <TextArea {...control} value={note} maxLength={VETTING.signalNoteMax} placeholder={copy.notePlaceholder} onChange={(event) => setNote(event.target.value)} />}
                    </Field>
                    <div className="flex gap-2">
                        <Button tone="outline" size="sm" pending={review.isPending} onPress={save}>
                            {copy.save}
                        </Button>
                        <Button tone="quiet" size="sm" isDisabled={review.isPending} onPress={() => setOpen(false)}>
                            {copy.cancel}
                        </Button>
                    </div>
                </div>
            ) : (
                <Button tone="quiet" size="sm" className="self-start" onPress={() => setOpen(true)}>
                    {copy.markReviewed}
                </Button>
            )}
        </li>
    );
}

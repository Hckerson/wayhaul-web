"use client";
import { useState } from "react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { FINANCE, POD_REJECT_REASONS } from "@/lib/finance/constants";
import type { PodRejectReason } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    loadId: string | null;
    pending: boolean;
    error: string | null;
    onClose: () => void;
    onReject: (reason: PodRejectReason, note: string) => void;
}

const copy = FINANCE_COPY.pods;
const OPTIONS = POD_REJECT_REASONS.map((value) => ({ value, label: copy.reasons[value] }));

export default function PodRejectDialog({ loadId, pending, error, onClose, onReject }: Props) {
    const [reason, setReason] = useState<PodRejectReason | null>(null);
    const [note, setNote] = useState("");
    const [missing, setMissing] = useState(false);

    const confirm = () => {
        if (!reason) return setMissing(true);
        onReject(reason, note.trim());
    };

    return (
        <ConfirmDialog
            isOpen={loadId !== null}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            title={fillTemplate(copy.rejectTitle, { load: loadId ?? "" })}
            consequence={copy.rejectConsequence}
            confirmLabel={copy.reject}
            cancelLabel={copy.cancel}
            onConfirm={confirm}
            pending={pending}
            error={error ?? undefined}
            destructive
        >
            <div className="flex flex-col gap-3">
                <Field id="pod-reject-reason" label={copy.reason} error={missing ? copy.reasonMissing : undefined}>
                    {(control) => (
                        <Select
                            {...control}
                            options={OPTIONS}
                            value={reason}
                            onChange={(next) => {
                                setReason(next);
                                setMissing(false);
                            }}
                            isRequired
                        />
                    )}
                </Field>
                <Field id="pod-reject-note" label={copy.note}>
                    {(control) => <TextArea {...control} rows={3} maxLength={FINANCE.noteMax} value={note} onChange={(event) => setNote(event.target.value)} />}
                </Field>
            </div>
        </ConfirmDialog>
    );
}

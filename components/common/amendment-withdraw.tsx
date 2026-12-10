"use client";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import TextArea from "@/components/ui/text-area";
import type { AmendmentDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import type { useDecideAmendment } from "@/lib/hooks/use-loads";
import { decisionProblem } from "@/lib/loads/amendments";
import { LOAD_REASON_MAX } from "@/lib/loads/constants";

interface Props {
    amendment: AmendmentDto;
    withdraw: ReturnType<typeof useDecideAmendment>["withdraw"];
}

const { withdraw: copy, decision } = AMENDMENT_COPY;

export default function AmendmentWithdraw({ amendment, withdraw }: Props) {
    const reasonId = useId();
    const [shown, setShown] = useState(false);
    const [reason, setReason] = useState("");
    const [checked, setChecked] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const problem = withdraw.isError ? decisionProblem(withdraw.error) : null;

    if (!shown) {
        return (
            <Button tone="outline" size="wide" onPress={() => setShown(true)}>
                {copy.action}
            </Button>
        );
    }

    return (
        <div className="border-border flex flex-col gap-3 border-t pt-3">
            <Field id={reasonId} label={copy.reason} hint={copy.reasonHint} error={checked && !reason.trim() ? decision.reasonMissing : undefined}>
                {(control) => <TextArea {...control} rows={3} value={reason} maxLength={LOAD_REASON_MAX} disabled={withdraw.isPending} onChange={(event) => setReason(event.target.value)} />}
            </Field>
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <Button
                tone="danger"
                size="wide"
                pending={withdraw.isPending}
                onPress={() => {
                    setChecked(true);
                    if (reason.trim()) setConfirming(true);
                }}
            >
                {copy.action}
            </Button>
            <ConfirmDialog
                isOpen={confirming}
                onOpenChange={setConfirming}
                kicker={amendment.id}
                title={copy.confirm.title}
                consequence={copy.confirm.consequence}
                confirmLabel={copy.confirm.confirm}
                cancelLabel={copy.confirm.cancel}
                destructive
                pending={withdraw.isPending}
                onConfirm={() => {
                    setConfirming(false);
                    withdraw.mutate({ version: amendment.version, reason });
                }}
            />
        </div>
    );
}

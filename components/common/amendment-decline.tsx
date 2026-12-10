"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import TextArea from "@/components/ui/text-area";
import type { AmendmentDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import type { useDecideAmendment } from "@/lib/hooks/use-loads";
import { decisionProblem } from "@/lib/loads/amendments";
import { LOAD_REASON_MAX } from "@/lib/loads/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    amendment: AmendmentDto;
    decline: ReturnType<typeof useDecideAmendment>["decline"];
    locked: boolean;
}

const { decision: copy } = AMENDMENT_COPY;

export default function AmendmentDecline({ amendment, decline, locked }: Props) {
    const reasonId = useId();
    const [key] = useState(() => nanoid());
    const [shown, setShown] = useState(false);
    const [reason, setReason] = useState("");
    const [release, setRelease] = useState(false);
    const [checked, setChecked] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const problem = decline.isError ? decisionProblem(decline.error) : null;
    const cancelLoad = amendment.material && release;
    const { confirmDecline: confirm } = copy;

    if (!shown) {
        return (
            <Button tone="outline" size="wide" isDisabled={locked} onPress={() => setShown(true)}>
                {copy.decline}
            </Button>
        );
    }

    return (
        <div className="border-border flex flex-col gap-3 border-t pt-3">
            <Field id={reasonId} label={copy.reason} hint={copy.reasonHint} error={checked && !reason.trim() ? copy.reasonMissing : undefined}>
                {(control) => <TextArea {...control} rows={3} value={reason} maxLength={LOAD_REASON_MAX} disabled={locked} onChange={(event) => setReason(event.target.value)} />}
            </Field>
            {amendment.material ? (
                <div className="flex flex-col gap-1">
                    <Checkbox isSelected={release} onChange={setRelease} isDisabled={locked}>
                        {copy.release}
                    </Checkbox>
                    <p className="text-text-muted pl-6 text-xs">{copy.releaseHint}</p>
                </div>
            ) : null}
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <Button
                tone="danger"
                size="wide"
                pending={decline.isPending}
                pendingLabel={copy.declining}
                isDisabled={locked}
                onPress={() => {
                    setChecked(true);
                    if (reason.trim()) setConfirming(true);
                }}
            >
                {copy.decline}
            </Button>
            <ConfirmDialog
                isOpen={confirming}
                onOpenChange={setConfirming}
                kicker={amendment.id}
                title={confirm.title}
                consequence={cancelLoad ? `${confirm.consequence} ${fillTemplate(confirm.release, { load: amendment.loadId })}` : confirm.consequence}
                confirmLabel={confirm.confirm}
                cancelLabel={confirm.cancel}
                destructive
                pending={decline.isPending}
                onConfirm={() => {
                    setConfirming(false);
                    decline.mutate({ version: amendment.version, reason, cancelLoad, idempotencyKey: key });
                }}
            />
        </div>
    );
}

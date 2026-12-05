"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import type { QuoteDeskRequestDto } from "@/lib/contract/schemas";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { useQuoteDeskActions } from "@/lib/hooks/use-quote-desk";
import { DECLINE_REASONS, QUOTE_DESK } from "@/lib/ops/constants";
import type { DeclineReason } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    request: QuoteDeskRequestDto;
}

const { answer: copy } = QUOTE_DESK_COPY;
const REASON_OPTIONS = DECLINE_REASONS.map((value) => ({ value, label: copy.reasons[value] }));

export default function QuoteDeclineForm({ request }: Props) {
    const fieldId = useId();
    const { decline } = useQuoteDeskActions(request.id);
    const announce = useAnnounce();
    const [reason, setReason] = useState<DeclineReason>(DECLINE_REASONS[0]);
    const [message, setMessage] = useState("");
    const [checked, setChecked] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [key] = useState(nanoid);
    const failure = decline.isError ? failureFrom(decline.error) : null;
    const problem = failure ? (failure.errorClass === "conflict" ? copy.conflict : errorMessage(failure)) : null;

    const review = () => {
        setChecked(true);
        if (message.trim()) setConfirming(true);
    };

    const send = () =>
        decline.mutate(
            { version: request.version, reason, message: message.trim(), idempotencyKey: key },
            {
                onSuccess: () => {
                    setConfirming(false);
                    announce({ message: fillTemplate(copy.declined, { shipper: request.shipper.name }) });
                },
                onError: () => setConfirming(false),
            },
        );

    return (
        <div className="flex flex-col gap-4">
            <Field id={`${fieldId}-reason`} label={copy.reason}>
                {(control) => <Select {...control} options={REASON_OPTIONS} value={reason} onChange={setReason} />}
            </Field>
            <Field id={`${fieldId}-message`} label={copy.message} hint={copy.messageHint} error={checked && !message.trim() ? copy.invalid.message : undefined}>
                {(control) => (
                    <Input
                        {...control}
                        value={message}
                        maxLength={QUOTE_DESK.textMax}
                        onChange={(event) => {
                            setMessage(event.target.value);
                            decline.reset();
                        }}
                    />
                )}
            </Field>
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <Button tone="outline" className="self-start" pending={decline.isPending} pendingLabel={copy.declining} onPress={review}>
                {copy.decline}
            </Button>
            <ConfirmDialog
                isOpen={confirming}
                onOpenChange={setConfirming}
                title={copy.confirmDecline.title}
                consequence={fillTemplate(copy.confirmDecline.consequence, { shipper: request.shipper.name })}
                confirmLabel={copy.confirmDecline.confirm}
                cancelLabel={copy.confirmDecline.cancel}
                onConfirm={send}
                pending={decline.isPending}
                destructive
            />
        </div>
    );
}

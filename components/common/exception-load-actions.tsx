"use client";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Panel from "@/components/ui/panel";
import TextArea from "@/components/ui/text-area";
import type { ExceptionDto } from "@/lib/contract/schemas";
import { EXCEPTION_ACTION_COPY } from "@/lib/data/ops/exception-action-copy";
import { CURRENCY, LOAD_REASON_MAX } from "@/lib/loads/constants";
import { EXCEPTION_TONU_CENTS } from "@/lib/ops/constants";
import type { ExceptionAction } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    exception: ExceptionDto;
    pending: boolean;
    problem: string | null;
    onAct: (action: ExceptionAction, note: string, chargeTonu: boolean) => void;
}

const { actions: copy } = EXCEPTION_ACTION_COPY;

export default function ExceptionLoadActions({ exception, pending, problem, onAct }: Props) {
    const noteId = useId();
    const [chosen, setChosen] = useState<ExceptionAction | null>(null);
    const [note, setNote] = useState("");
    const [tonu, setTonu] = useState(false);
    const mine = exception.owner?.mine === true;
    const currency = exception.load.carrierPay?.currency ?? exception.load.shipperPrice?.currency ?? CURRENCY;
    const amount = formatMoney(exception.detentionCents ?? 0, currency);
    const confirm = chosen ? copy.confirms[chosen] : null;

    return (
        <Panel label={copy.label}>
            {!mine ? <p className="text-text-secondary text-xs">{copy.claimFirst}</p> : null}
            {mine && exception.allowedActions.length === 0 ? <p className="text-text-secondary text-xs">{copy.none}</p> : null}
            {mine && exception.allowedActions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                    {exception.allowedActions.map((action) => (
                        <Button key={action} tone={action === "cancel" ? "danger" : "outline"} size="sm" isDisabled={pending} onPress={() => setChosen(action)}>
                            {copy.names[action]}
                        </Button>
                    ))}
                </div>
            ) : null}
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <ConfirmDialog
                isOpen={chosen !== null}
                onOpenChange={(open) => {
                    if (!open) setChosen(null);
                }}
                kicker={exception.loadId}
                title={confirm ? fillTemplate(confirm.title, { load: exception.loadId }) : ""}
                consequence={confirm ? fillTemplate(confirm.consequence, { amount }) : ""}
                confirmLabel={copy.confirm}
                cancelLabel={copy.keep}
                destructive={chosen === "cancel" || chosen === "retender"}
                pending={pending}
                onConfirm={() => {
                    if (chosen) onAct(chosen, note, chosen === "cancel" && tonu);
                    setChosen(null);
                    setNote("");
                    setTonu(false);
                }}
            >
                <div className="flex flex-col gap-3">
                    {chosen === "cancel" ? (
                        <Checkbox isSelected={tonu} onChange={setTonu}>
                            {fillTemplate(copy.tonu, { amount: formatMoney(EXCEPTION_TONU_CENTS, currency) })}
                        </Checkbox>
                    ) : null}
                    <Field id={noteId} label={copy.note}>
                        {(control) => <TextArea {...control} rows={2} value={note} maxLength={LOAD_REASON_MAX} onChange={(event) => setNote(event.target.value)} />}
                    </Field>
                </div>
            </ConfirmDialog>
        </Panel>
    );
}

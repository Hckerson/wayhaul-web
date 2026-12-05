"use client";
import { nanoid } from "nanoid";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import CustomQuoteStatus from "@/components/common/custom-quote-status";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { TIME_MS } from "@/lib/constants";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import type { LoadQuoteDto } from "@/lib/contract/schemas";
import { CUSTOM_QUOTE_COPY as copy } from "@/lib/data/loads/custom-quote-copy";
import { useNow } from "@/lib/hooks/use-now";
import { useQuoteRequestActions, useQuoteRequests } from "@/lib/hooks/use-quote-requests";
import { QUOTE_DESK } from "@/lib/ops/constants";
import { ageOf } from "@/lib/tracking/view";
import type { QuoteRequestReason } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    draftId: string;
    version: number;
    quote: LoadQuoteDto | null;
    reason: QuoteRequestReason | null;
    intent: boolean;
    onPriced: (quote: LoadQuoteDto) => void;
}

export default function CustomQuote({ draftId, version, quote, reason, intent, onPriced }: Props) {
    const fieldId = useId();
    const requests = useQuoteRequests(draftId);
    const { request, withdraw } = useQuoteRequestActions(draftId);
    const announce = useAnnounce();
    const now = useNow();
    const [asking, setAsking] = useState(intent);
    const [note, setNote] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [key, setKey] = useState(nanoid);
    const applied = useRef<string | null>(null);
    const latest = requests.data?.[0] ?? null;
    const failure = request.isError ? failureFrom(request.error) : withdraw.isError ? failureFrom(withdraw.error) : null;
    const problem = failure ? (failure.errorClass === "conflict" ? copy.taken : errorMessage(failure)) : null;
    const age = now !== null && requests.dataUpdatedAt > 0 ? (now - requests.dataUpdatedAt) / TIME_MS.minute : 0;

    const apply = useEffectEvent((priced: LoadQuoteDto) => {
        if (quote?.id === priced.id) return;
        onPriced(priced);
        announce({ message: fillTemplate(copy.announce.priced, { amount: formatMoney(priced.price.totalCents, priced.price.currency) }) });
    });

    useEffect(() => {
        if (latest?.status !== "priced" || !latest.quote || applied.current === latest.id) return;
        applied.current = latest.id;
        apply(latest.quote);
    }, [latest]);

    const send = () => {
        if (!reason) return;
        request.mutate(
            { version, reason, note: note.trim() || undefined, idempotencyKey: key },
            {
                onSuccess: () => {
                    setAsking(false);
                    setKey(nanoid());
                    announce({ message: copy.announce.sent });
                },
            },
        );
    };

    const withdrawLatest = () => {
        if (!latest) return;
        withdraw.mutate(latest, {
            onSuccess: () => {
                setConfirming(false);
                announce({ message: copy.announce.withdrawn });
            },
        });
    };

    const offer = reason ? copy.offer[reason] : null;
    const offering = offer !== null && latest?.status !== "requested" && latest?.status !== "priced";
    if (!latest && !reason && !intent) return null;

    return (
        <section aria-label={copy.label} className="border-border flex flex-col gap-3 border-l-2 pl-4">
            <span className="haulr-label text-text-muted">{copy.label}</span>
            {latest ? <CustomQuoteStatus request={latest} withdrawing={withdraw.isPending} onWithdraw={() => setConfirming(true)} onAgain={reason ? () => setAsking(true) : null} /> : null}
            {!latest && !reason ? <p className="text-text-secondary text-sm">{copy.notNeeded}</p> : null}
            {offering && (!latest || asking) ? (
                <div className="flex flex-col gap-3">
                    {latest ? null : (
                        <p className="text-text-secondary text-sm">
                            {offer} {fillTemplate(copy.promise, { hours: String(QUOTE_DESK.responseHours) })}
                        </p>
                    )}
                    {asking ? (
                        <>
                            <Field id={`${fieldId}-note`} label={copy.note} hint={copy.noteHint}>
                                {(control) => <Input {...control} value={note} maxLength={QUOTE_DESK.textMax} onChange={(event) => setNote(event.target.value)} />}
                            </Field>
                            <div className="flex flex-wrap gap-2">
                                <Button tone="outline" size="sm" pending={request.isPending} pendingLabel={copy.sending} onPress={send}>
                                    {copy.send}
                                </Button>
                                <Button tone="ghost" size="sm" isDisabled={request.isPending} onPress={() => setAsking(false)}>
                                    {copy.cancel}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <Button tone="outline" size="sm" className="self-start" onPress={() => setAsking(true)}>
                            {copy.ask}
                        </Button>
                    )}
                </div>
            ) : null}
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            {age >= QUOTE_DESK.staleMinutes ? <p className="text-text-muted text-xs">{fillTemplate(copy.asOf, { age: ageOf(age) })}</p> : null}
            <ConfirmDialog
                isOpen={confirming}
                onOpenChange={setConfirming}
                title={copy.confirm.title}
                consequence={copy.confirm.consequence}
                confirmLabel={copy.confirm.confirm}
                cancelLabel={copy.confirm.cancel}
                onConfirm={withdrawLatest}
                pending={withdraw.isPending}
                destructive
                error={withdraw.isError && failure ? errorMessage(failure) : undefined}
            />
        </section>
    );
}

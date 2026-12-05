"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import DateField from "@/components/ui/date-field";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { BIDDING } from "@/lib/bids/constants";
import { TIME_MS } from "@/lib/constants";
import type { MyBidDto } from "@/lib/contract/schemas";
import { CARRIER_BID_COPY as copy } from "@/lib/data/bids/carrier-copy";
import { useCarrierBidActions } from "@/lib/hooks/use-bids";
import { stopMoment } from "@/lib/loads/view";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { centsFrom, formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    loadId: string;
    mine: MyBidDto;
    timeZone: string;
    onSent: () => void;
}

const firstExpiry = (latest: string) => {
    const now = new Date().getTime();
    return { min: new Date(now + BIDDING.minExpiryMs).toISOString(), value: new Date(Math.min(now + BIDDING.defaultExpiryHours * TIME_MS.hour, Date.parse(latest))).toISOString() };
};

export default function CarrierBidForm({ loadId, mine, timeZone, onSent }: Props) {
    const fieldId = useId();
    const { submit } = useCarrierBidActions(loadId);
    const announce = useAnnounce();
    const [key] = useState(nanoid);
    const [bounds] = useState(() => firstExpiry(mine.latestExpiry));
    const [amount, setAmount] = useState("");
    const [expiry, setExpiry] = useState<string | null>(bounds.value);
    const [note, setNote] = useState("");
    const [checked, setChecked] = useState(false);
    const money = (cents: number) => formatMoney(cents, mine.currency);
    const { minCents, maxCents } = mine.range;
    const cents = centsFrom(amount);
    const amountOk = cents !== null && cents >= minCents && cents <= maxCents;
    const expiryOk = expiry !== null && Date.parse(expiry) >= Date.parse(bounds.min) && Date.parse(expiry) <= Date.parse(mine.latestExpiry);
    const failure = submit.isError ? failureFrom(submit.error) : null;

    const send = () => {
        setChecked(true);
        if (!amountOk || !expiryOk || cents === null || expiry === null) return;
        submit.mutate(
            { amountCents: cents, expiresAt: expiry, note: note.trim() || undefined, idempotencyKey: key },
            {
                onSuccess: () => {
                    announce({ message: copy.sent });
                    onSent();
                },
            },
        );
    };

    return (
        <div className="flex flex-col gap-4">
            <p className="text-text-secondary text-xs">{fillTemplate(copy.intro, { pay: money(mine.postedPayCents) })}</p>
            <Field
                id={`${fieldId}-amount`}
                label={copy.amount}
                hint={fillTemplate(copy.hint, { min: money(minCents), max: money(maxCents) })}
                error={checked && !amountOk ? fillTemplate(copy.invalid, { min: money(minCents), max: money(maxCents) }) : undefined}
            >
                {(control) => <Input {...control} inputMode="decimal" unit="$" value={amount} onChange={(event) => setAmount(event.target.value)} />}
            </Field>
            <Field
                id={`${fieldId}-expiry`}
                label={copy.expiry}
                hint={fillTemplate(copy.expiryHint, { pickup: stopMoment(mine.latestExpiry, timeZone) })}
                error={checked && !expiryOk ? copy.expiryInvalid : undefined}
            >
                {(control) => <DateField {...control} value={expiry} onChange={setExpiry} min={bounds.min} max={mine.latestExpiry} granularity="minute" timeZone={timeZone} />}
            </Field>
            <Field id={`${fieldId}-note`} label={copy.note}>
                {(control) => <Input {...control} value={note} maxLength={BIDDING.noteMax} onChange={(event) => setNote(event.target.value)} />}
            </Field>
            {failure ? (
                <p role="alert" className="text-error text-xs">
                    {errorMessage(failure)}
                </p>
            ) : null}
            <Button tone="outline" className="self-start" pending={submit.isPending} pendingLabel={copy.submitting} onPress={send}>
                {copy.submit}
            </Button>
        </div>
    );
}

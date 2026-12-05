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
import { CURRENCY } from "@/lib/loads/constants";
import { QUOTE_DESK } from "@/lib/ops/constants";
import { marginOf, validityOptions } from "@/lib/ops/quote-desk";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { centsFrom, formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    request: QuoteDeskRequestDto;
}

const { answer: copy } = QUOTE_DESK_COPY;
const money = (cents: number) => formatMoney(cents, CURRENCY);
const hoursText = (hours: number) => pluralize(hours, copy.hours);

export default function QuotePriceForm({ request }: Props) {
    const fieldId = useId();
    const { policy } = request;
    const { price } = useQuoteDeskActions(request.id);
    const announce = useAnnounce();
    const [entries, setEntries] = useState({ price: "", pay: "", accessorials: "" });
    const [hours, setHours] = useState(String(policy.validityDefaultHours));
    const [checked, setChecked] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [key] = useState(nanoid);
    const priceCents = centsFrom(entries.price);
    const payCents = centsFrom(entries.pay);
    const margin = priceCents && payCents ? marginOf(priceCents, payCents) : null;
    const belowFloor = margin !== null && margin.percent < policy.marginFloorPercent;
    const floor = String(policy.marginFloorPercent);
    const failure = price.isError ? failureFrom(price.error) : null;
    const problem = failure ? (failure.errorClass === "conflict" ? copy.conflict : errorMessage(failure)) : null;
    const hourOptions = validityOptions(policy.validityCapHours).map((value) => ({ value: String(value), label: hoursText(value) }));

    const update = (field: keyof typeof entries) => (value: string) => {
        setEntries((current) => ({ ...current, [field]: value }));
        price.reset();
    };

    const review = () => {
        setChecked(true);
        if (priceCents && payCents && !belowFloor) setConfirming(true);
    };

    const send = () => {
        if (!priceCents || !payCents) return;
        const input = { version: request.version, shipperPriceCents: priceCents, carrierPayCents: payCents, validityHours: Number(hours), idempotencyKey: key };
        price.mutate(entries.accessorials.trim() ? { ...input, accessorials: entries.accessorials.trim() } : input, {
            onSuccess: () => {
                setConfirming(false);
                announce({ message: fillTemplate(copy.priced, { shipper: request.shipper.name }) });
            },
            onError: () => setConfirming(false),
        });
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`${fieldId}-price`} label={copy.shipperPrice} error={checked && !priceCents ? copy.invalid.price : checked && belowFloor && margin ? fillTemplate(copy.belowFloor, { percent: String(margin.percent), floor }) : undefined}>
                    {(control) => <Input {...control} inputMode="decimal" unit="$" value={entries.price} onChange={(event) => update("price")(event.target.value)} />}
                </Field>
                <Field id={`${fieldId}-pay`} label={copy.carrierPay} error={checked && !payCents ? copy.invalid.pay : undefined}>
                    {(control) => <Input {...control} inputMode="decimal" unit="$" value={entries.pay} onChange={(event) => update("pay")(event.target.value)} />}
                </Field>
            </div>
            <p aria-live="polite" className={belowFloor ? "text-error text-xs" : "text-text-secondary text-xs"}>
                {margin ? fillTemplate(belowFloor ? copy.belowFloor : copy.margin, { percent: String(margin.percent), amount: money(margin.cents), floor }) : ""}
            </p>
            <Field id={`${fieldId}-validity`} label={copy.validity} hint={fillTemplate(copy.validityHint, { cap: String(policy.validityCapHours) })}>
                {(control) => <Select {...control} options={hourOptions} value={hours} onChange={setHours} />}
            </Field>
            <Field id={`${fieldId}-accessorials`} label={copy.accessorials} hint={copy.accessorialsHint}>
                {(control) => <Input {...control} value={entries.accessorials} maxLength={QUOTE_DESK.textMax} onChange={(event) => update("accessorials")(event.target.value)} />}
            </Field>
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <Button tone="ink" className="self-start" pending={price.isPending} pendingLabel={copy.sending} onPress={review}>
                {copy.send}
            </Button>
            <ConfirmDialog
                isOpen={confirming}
                onOpenChange={setConfirming}
                title={copy.confirmPrice.title}
                consequence={fillTemplate(copy.confirmPrice.consequence, {
                    shipper: request.shipper.name,
                    price: money(priceCents ?? 0),
                    validity: hoursText(Number(hours)),
                    pay: money(payCents ?? 0),
                })}
                confirmLabel={copy.confirmPrice.confirm}
                cancelLabel={copy.confirmPrice.cancel}
                onConfirm={send}
                pending={price.isPending}
            />
        </div>
    );
}

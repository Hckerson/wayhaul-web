"use client";
import { nanoid } from "nanoid";
import { useState } from "react";
import InvoiceBatchOutcome from "@/components/common/invoice-batch-outcome";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import RadioGroup from "@/components/ui/radio-group";
import Skeleton from "@/components/ui/skeleton";
import { PAYMENT_LIMITS } from "@/lib/billing/constants";
import { batchRefusal, outcomeSummary } from "@/lib/billing/invoice-list";
import { defaultMethod, invoiceDay, methodName, methodOptions } from "@/lib/billing/invoice-view";
import type { InvoiceListItemDto } from "@/lib/contract/schemas";
import { INVOICE_COPY } from "@/lib/data/billing/invoice-copy";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import { useBatchPayInvoices, usePaymentMethods } from "@/lib/hooks/use-invoice";
import { useNow } from "@/lib/hooks/use-now";
import { useSlow } from "@/lib/hooks/use-slow";
import { CURRENCY } from "@/lib/loads/constants";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    invoices: readonly InvoiceListItemDto[];
    onPaid: () => void;
}

const { batch: copy, table } = INVOICES_COPY;
const money = (cents: number) => formatMoney(cents, CURRENCY);

export default function InvoiceBatchDialog({ isOpen, onClose, invoices, onPaid }: Props) {
    const methods = usePaymentMethods();
    const pay = useBatchPayInvoices();
    const announce = useAnnounce();
    const now = useNow();
    const slow = useSlow(pay.isPending, PAYMENT_LIMITS.slowMs);
    const [key, setKey] = useState(nanoid);
    const [chosen, setChosen] = useState<string | null>(null);
    const list = methods.data ?? [];
    const method = list.find((candidate) => candidate.id === (chosen ?? defaultMethod(list)?.id)) ?? null;
    const payable = invoices.filter((invoice) => invoice.payableCents > 0);
    const total = payable.reduce((sum, invoice) => sum + invoice.payableCents, 0);
    const held = invoices.reduce((sum, invoice) => sum + invoice.disputedCents, 0);
    const count = pluralize(payable.length, table.results);
    const result = pay.data ?? null;
    const failure = pay.isError ? failureFrom(pay.error) : null;
    const refused = result ? batchRefusal(result) : null;
    const problem = refused ?? (failure ? (failure.errorClass === "unavailable" ? copy.outage : errorMessage(failure)) : null);
    const done = result?.status === "processed";

    const submit = () => {
        if (!method) return;
        const items = payable.map((invoice) => ({ invoiceId: invoice.id, version: invoice.version, amountCents: invoice.payableCents }));
        pay.mutate({ items, methodId: method.id, idempotencyKey: key }, {
            onSuccess: (outcome) => {
                announce({ message: batchRefusal(outcome) ?? outcomeSummary(outcome) });
                if (outcome.status === "processed") onPaid();
            },
        });
    };

    const choose = (methodId: string) => {
        setChosen(methodId);
        setKey(nanoid());
        pay.reset();
    };

    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={(open) => (open || pay.isPending ? undefined : onClose())}
            title={copy.title}
            kicker={copy.kicker}
            dismissable={!pay.isPending}
            width="md"
            footer={
                <div className="flex flex-wrap justify-end gap-2">
                    {done ? (
                        <Button tone="ink" onPress={onClose}>
                            {copy.done}
                        </Button>
                    ) : (
                        <>
                            <Button tone="ghost" isDisabled={pay.isPending} onPress={onClose}>
                                {copy.cancel}
                            </Button>
                            <Button tone="ink" pending={pay.isPending} pendingLabel={copy.paying} disabledReason={method ? undefined : copy.noMethods} onPress={submit}>
                                {fillTemplate(copy.pay, { amount: money(total) })}
                            </Button>
                        </>
                    )}
                </div>
            }
        >
            {done && result ? (
                <InvoiceBatchOutcome result={result} invoices={invoices} />
            ) : (
                <div className="flex flex-col gap-4">
                    <p className="text-text-secondary text-sm">{fillTemplate(copy.scope, { count, amount: money(total) })}</p>
                    {held > 0 ? <p className="text-text-muted text-xs">{fillTemplate(copy.excluded, { amount: money(held) })}</p> : null}
                    {methods.isPending ? <Skeleton lines={3} /> : null}
                    {!methods.isPending && list.length === 0 ? <p className="text-text-secondary text-xs">{copy.noMethods}</p> : null}
                    {list.length > 0 ? <RadioGroup legend={copy.method} options={methodOptions(list)} value={method?.id ?? null} onChange={choose} isDisabled={pay.isPending} /> : null}
                    {method && now !== null ? (
                        <p className="text-text border-border border-l-2 pl-3 text-sm">
                            {fillTemplate(copy.statement, { amount: money(total), count, method: methodName(method), date: invoiceDay(new Date(now).toISOString()) })}
                        </p>
                    ) : null}
                    {pay.isPending ? (
                        <p role="status" className="text-text-secondary text-xs">
                            {slow ? INVOICE_COPY.payment.slow : copy.paying}
                        </p>
                    ) : null}
                    {problem ? (
                        <p role="alert" className="text-error text-xs">
                            {problem}
                        </p>
                    ) : null}
                </div>
            )}
        </Dialog>
    );
}

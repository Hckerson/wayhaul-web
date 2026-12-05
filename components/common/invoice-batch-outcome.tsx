"use client";
import { Download } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import type { InvoiceBatchResultDto, InvoiceListItemDto, InvoiceOutcomeDto } from "@/lib/contract/schemas";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import { useRemittance } from "@/lib/hooks/use-invoice";
import { outcomeSummary } from "@/lib/billing/invoice-list";
import { CURRENCY } from "@/lib/loads/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    result: InvoiceBatchResultDto;
    invoices: readonly InvoiceListItemDto[];
}

const { batch: copy } = INVOICES_COPY;
const ORDER: readonly InvoiceOutcomeDto["status"][] = ["failed", "skipped", "paid"];

export default function InvoiceBatchOutcome({ result, invoices }: Props) {
    const remittance = useRemittance();
    const numberOf = (invoiceId: string) => invoices.find((invoice) => invoice.id === invoiceId)?.number ?? invoiceId;

    return (
        <div className="flex flex-col gap-4">
            <p role="status" className="text-text text-sm">
                {outcomeSummary(result)}
            </p>
            {result.payment ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-signal-success text-xs tabular-nums">{fillTemplate(copy.paidTotal, { amount: formatMoney(result.paidCents, CURRENCY), reference: result.payment.reference })}</p>
                    <Button
                        tone="link"
                        size="sm"
                        icon={Download}
                        pending={remittance.isPending}
                        onPress={() => result.payment && remittance.mutate(result.payment.id, { onSuccess: ({ url }) => window.location.assign(url) })}
                    >
                        {copy.remittance}
                    </Button>
                </div>
            ) : null}
            {ORDER.map((status) => {
                const group = result.outcomes.filter((outcome) => outcome.status === status);
                if (group.length === 0) return null;
                return (
                    <section key={status} aria-label={copy.sections[status]} className="flex flex-col gap-1.5">
                        <h3 className={status === "failed" ? "haulr-label text-error" : "haulr-label text-text-muted"}>{copy.sections[status]}</h3>
                        <ul className="border-border flex flex-col border-t">
                            {group.map((outcome) => (
                                <li key={outcome.invoiceId} className="border-border flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b py-2 text-xs">
                                    <span className="text-text font-mono">{numberOf(outcome.invoiceId)}</span>
                                    <span className="text-text-secondary tabular-nums">{formatMoney(outcome.amountCents, CURRENCY)}</span>
                                    {outcome.reason ? <span className="text-text-secondary basis-full">{copy.reasons[outcome.reason]}</span> : null}
                                </li>
                            ))}
                        </ul>
                    </section>
                );
            })}
        </div>
    );
}

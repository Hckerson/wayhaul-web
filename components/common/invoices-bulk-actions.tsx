"use client";
import { Download } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import { CURRENCY } from "@/lib/loads/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    payableCents: number;
    onPay: () => void;
    onDownload: () => void;
}

const { bulk: copy } = INVOICES_COPY;

export default function InvoicesBulkActions({ payableCents, onPay, onDownload }: Props) {
    return (
        <>
            <Button tone="ink" size="sm" disabledReason={payableCents > 0 ? undefined : copy.nothing} onPress={onPay}>
                {fillTemplate(copy.pay, { amount: formatMoney(payableCents, CURRENCY) })}
            </Button>
            <Button tone="outline" size="sm" icon={Download} onPress={onDownload}>
                {copy.download}
            </Button>
        </>
    );
}

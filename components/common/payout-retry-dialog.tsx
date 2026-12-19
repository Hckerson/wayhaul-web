"use client";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import type { PayoutFailureDto } from "@/lib/contract/schemas";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    failure: PayoutFailureDto | null;
    pending: boolean;
    error: string | null;
    onClose: () => void;
    onConfirm: () => void;
}

const copy = FINANCE_COPY.payouts;

export default function PayoutRetryDialog({ failure, pending, error, onClose, onConfirm }: Props) {
    const amount = failure ? formatMoney(failure.amountCents, failure.currency) : "";

    return (
        <ConfirmDialog
            isOpen={failure !== null}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            title={fillTemplate(copy.retryTitle, { amount, payee: failure?.payee ?? "" })}
            consequence={fillTemplate(copy.retryConsequence, { last4: failure?.accountLast4 ?? "" })}
            confirmLabel={copy.confirm}
            cancelLabel={copy.cancel}
            onConfirm={onConfirm}
            pending={pending}
            error={error ?? undefined}
        />
    );
}

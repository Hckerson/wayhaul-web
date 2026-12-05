"use client";
import { useState } from "react";
import { nanoid } from "nanoid";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Skeleton from "@/components/ui/skeleton";
import type { QuickPayOutcomeDto } from "@/lib/contract/schemas";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { useQuickPayQuote, useRequestQuickPay } from "@/lib/hooks/use-settlements";
import { arrivalText } from "@/lib/settlements/view";
import type { ActionFailure } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    settlementIds: readonly string[];
    onClose: () => void;
    onDone: (outcome: QuickPayOutcomeDto) => void;
}

const copy = SETTLEMENTS_COPY.quickPay;

const problemOf = (failure: ActionFailure | null) => {
    if (!failure) return undefined;
    if (failure.errorClass === "unavailable") return copy.unavailable;
    return failure.errorClass === "validation" ? copy.payout : errorMessage(failure);
};

export default function QuickPayDialog({ settlementIds, onClose, onDone }: Props) {
    const quote = useQuickPayQuote(settlementIds);
    const request = useRequestQuickPay();
    const [idempotencyKey] = useState(() => nanoid());
    const data = quote.data;
    const eligible = data?.items.filter((item) => item.eligible) ?? [];
    const skipped = data?.items.filter((item) => !item.eligible) ?? [];
    const money = (cents: number) => (data ? formatMoney(cents, data.currency) : "");
    const percent = data ? String(data.feePercent) : "";

    const consequence = () => {
        if (!data) return quote.isError ? "" : copy.loading;
        if (eligible.length === 0) return copy.none;
        return fillTemplate(copy.consequence, { net: money(data.totals.netCents), time: arrivalText(data.arrivesBy), fee: money(data.totals.feeCents), percent });
    };

    const confirm = () => {
        if (eligible.length === 0) return;
        request.mutate({ settlementIds: eligible.map((item) => item.settlementId), idempotencyKey }, { onSuccess: onDone });
    };

    const rows = data
        ? [
              { term: copy.amount, value: money(data.totals.grossCents) },
              { term: fillTemplate(copy.fee, { percent }), value: `−${money(data.totals.feeCents)}` },
              { term: copy.net, value: money(data.totals.netCents) },
          ]
        : [];

    return (
        <ConfirmDialog
            isOpen
            onOpenChange={(open) => (open ? undefined : onClose())}
            kicker={copy.kicker}
            title={copy.title}
            consequence={consequence()}
            confirmLabel={copy.confirm}
            cancelLabel={copy.cancel}
            pending={request.isPending}
            error={problemOf(failureFrom(quote.error ?? request.error))}
            onConfirm={confirm}
        >
            {!data && !quote.isError ? <Skeleton lines={3} /> : null}
            {data && eligible.length > 0 ? (
                <dl className="border-border flex flex-col gap-1.5 border-y py-2 text-sm">
                    {rows.map(({ term, value }) => (
                        <div key={term} className="flex items-baseline justify-between gap-3">
                            <dt className="text-text-secondary">{term}</dt>
                            <dd className="text-text font-mono tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>
            ) : null}
            {skipped.length > 0 ? (
                <div className="flex flex-col gap-1 text-xs">
                    <p className="haulr-label text-text-muted">{copy.skipped}</p>
                    <ul className="text-text-secondary flex flex-col gap-0.5">
                        {skipped.map((item) => (
                            <li key={item.settlementId}>{fillTemplate(copy.skippedNamed, { load: item.loadId, reason: item.reason ? SETTLEMENTS_COPY.reasons[item.reason] : "" })}</li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </ConfirmDialog>
    );
}

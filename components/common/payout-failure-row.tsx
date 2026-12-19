"use client";
import Link from "next/link";
import Button from "@/components/ui/button";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import type { PayoutFailureDto } from "@/lib/contract/schemas";
import { FINANCE_COPY, PAYOUT_REASONS } from "@/lib/data/finance/copy";
import { useNow } from "@/lib/hooks/use-now";
import { minutesSince } from "@/lib/loads/tracking";
import { ageOf } from "@/lib/tracking/view";
import { RECORD_LINK } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    failure: PayoutFailureDto;
    onRetry: (failure: PayoutFailureDto) => void;
}

const copy = FINANCE_COPY.payouts;

export default function PayoutFailureRow({ failure, onRetry }: Props) {
    const now = useNow();
    const since = (iso: string) => (now === null ? "" : ageOf(minutesSince(iso, now)));
    const status =
        failure.state === "retried" ? (
            <StatusLabel label={fillTemplate(copy.retriedBy, { name: failure.retriedBy ?? "" })} tone="success" />
        ) : failure.state === "awaitingProcessor" && failure.awaitingSince ? (
            <p className="text-text-secondary text-xs">{fillTemplate(copy.awaiting, { age: since(failure.awaitingSince) })}</p>
        ) : failure.retryable ? (
            <Button tone="ink" size="sm" onPress={() => onRetry(failure)}>
                {copy.retry}
            </Button>
        ) : (
            <p className="text-text-secondary text-xs">{copy.blocked}</p>
        );

    return (
        <li className="border-border flex flex-col gap-2 border-b py-3 text-sm last:border-b-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-text font-medium tabular-nums">{formatMoney(failure.amountCents, failure.currency)}</span>
                <span className="text-text-muted font-mono text-xs">{fillTemplate(copy.load, { load: failure.loadId })}</span>
            </div>
            <p className="text-text">{fillTemplate(copy.payee, { payee: failure.payee, last4: failure.accountLast4 })}</p>
            <p className="text-text-secondary">{PAYOUT_REASONS[failure.reason]}</p>
            <p className="text-text-muted text-xs">{fillTemplate(copy.failed, { age: since(failure.failedAt), code: failure.code })}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {status}
                <Link href={appRoutes.load(failure.loadId)} className={RECORD_LINK}>
                    {copy.message}
                </Link>
            </div>
        </li>
    );
}

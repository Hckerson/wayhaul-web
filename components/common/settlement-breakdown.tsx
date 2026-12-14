"use client";
import ClaimItemLink from "@/components/common/claim-item-link";
import MoneyBreakdown from "@/components/common/money-breakdown";
import SectionFailure from "@/components/common/section-failure";
import Skeleton from "@/components/ui/skeleton";
import { CLAIMS } from "@/lib/claims/constants";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { useSettlement } from "@/lib/hooks/use-settlements";
import { failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";

interface Props {
    settlementId: string;
}

const copy = SETTLEMENTS_COPY.breakdown;

export default function SettlementBreakdown({ settlementId }: Props) {
    const detail = useSettlement(settlementId);
    const data = detail.data;

    if (!data) {
        if (!detail.isError) return <Skeleton lines={3} />;
        const failure = failureFrom(detail.error);
        return failure?.errorClass === "not-found" ? <p className="text-text-secondary text-sm">{copy.missing}</p> : <SectionFailure label={copy.label} failure={failure} onRetry={() => void detail.refetch()} />;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 md:items-start">
            {data.money ? <MoneyBreakdown label={copy.label} money={data.money} /> : null}
            <section aria-label={copy.deductions} className="flex flex-col gap-2">
                <h3 className="haulr-label text-text-muted">{copy.deductions}</h3>
                {data.deductions.length === 0 ? (
                    <p className="text-text-secondary text-sm">{copy.none}</p>
                ) : (
                    <ul className="divide-border border-border flex flex-col divide-y border-y">
                        {data.deductions.map((deduction) => (
                            <li key={deduction.id} className="flex flex-col gap-0.5 py-2">
                                <p className="flex items-baseline justify-between gap-3 text-sm">
                                    <span className="text-text">{deduction.label}</span>
                                    {deduction.amountCents === null ? null : <span className="text-text font-mono tabular-nums">{formatMoney(deduction.amountCents, data.settlement.currency)}</span>}
                                </p>
                                <p className="text-text-secondary text-xs text-pretty">{deduction.reason}</p>
                                {deduction.amountCents !== null && deduction.amountCents > 0 && !deduction.id.includes(CLAIMS.referencePrefix) ? (
                                    <ClaimItemLink loadId={data.settlement.loadId} itemId={deduction.id} label={deduction.label} />
                                ) : deduction.disputed ? (
                                    <p className="text-signal-warning text-xs">{copy.disputed}</p>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

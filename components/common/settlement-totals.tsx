"use client";
import clsx from "clsx";
import { format, startOfMonth } from "date-fns";
import { Button as AriaButton } from "react-aria-components";
import SectionFailure from "@/components/common/section-failure";
import Skeleton from "@/components/ui/skeleton";
import { CARRIER_DASHBOARD } from "@/lib/carrier/constants";
import type { SettlementBucketDto } from "@/lib/contract/schemas";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { useSettlementSummary } from "@/lib/hooks/use-settlement-summary";
import type { SettlementFilters } from "@/lib/types";
import { FOCUS_RING } from "@/lib/ui/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    onFilter: (filters: Partial<SettlementFilters>) => void;
}

type Total = "scheduled" | "quickPay" | "paidThisMonth" | "failed";

const copy = SETTLEMENTS_COPY;
const DATE_VALUE = "yyyy-MM-dd";
const LABELS: Record<Total, string> = { scheduled: copy.totals.scheduled, quickPay: copy.totals.eligible, paidThisMonth: copy.totals.paid, failed: copy.totals.failed };

const filtersOf = (total: Total): Partial<SettlementFilters> => {
    if (total === "quickPay") return { tab: "all", eligible: true };
    if (total === "paidThisMonth") return { tab: "paid", eligible: false, from: format(startOfMonth(new Date()), DATE_VALUE), to: null, dateField: "paid" };
    return { tab: total, eligible: false };
};

export default function SettlementTotals({ onFilter }: Props) {
    const summary = useSettlementSummary();
    const data = summary.data;

    if (!data) return summary.isError ? <SectionFailure label={copy.totals.label} failure={failureFrom(summary.error)} onRetry={() => void summary.refetch()} /> : <Skeleton lines={2} className="max-w-3xl" />;

    const amount = ({ amountCents }: SettlementBucketDto) => (amountCents === null ? null : formatMoney(amountCents, data.currency));

    return (
        <section aria-label={copy.totals.label} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
                {(["scheduled", "quickPay", "paidThisMonth", "failed"] as const).map((total) => {
                    const bucket = data[total];
                    const alarming = total === "failed" && bucket.loads > 0;
                    return (
                        <AriaButton
                            key={total}
                            onPress={() => onFilter(filtersOf(total))}
                            className={clsx(FOCUS_RING, "hover:border-text flex min-w-0 cursor-pointer flex-col gap-1 border-l-2 py-1 pl-3 text-left transition-colors", alarming ? "border-signal-danger" : "border-border")}
                        >
                            <span className="haulr-label text-text-muted">{LABELS[total]}</span>
                            <span className={clsx("font-mono text-lg tabular-nums", alarming ? "text-signal-danger" : "text-text")}>{amount(bucket) ?? pluralize(bucket.loads, copy.loads)}</span>
                            {amount(bucket) ? <span className="text-text-muted text-xs">{pluralize(bucket.loads, copy.loads)}</span> : null}
                        </AriaButton>
                    );
                })}
            </div>
            <div className="text-text-secondary flex flex-col gap-1 text-xs text-pretty">
                {data.failed.loads > 0 ? <p className="text-signal-danger">{copy.totals.failedFix}</p> : null}
                {data.awaitingPod > 0 ? <p>{pluralize(data.awaitingPod, copy.totals.awaitingPod)}</p> : null}
                <p className="text-text-muted">
                    {fillTemplate(copy.totals.timing, { days: String(CARRIER_DASHBOARD.payoutBusinessDays) })}
                    {data.amountsVisible ? "" : ` ${copy.totals.hidden}`}
                </p>
            </div>
        </section>
    );
}

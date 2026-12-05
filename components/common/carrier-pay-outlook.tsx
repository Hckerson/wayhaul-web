"use client";
import clsx from "clsx";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import SectionFailure from "@/components/common/section-failure";
import UpdatedAge from "@/components/common/updated-age";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import { CARRIER_DASHBOARD } from "@/lib/carrier/constants";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { useSettlementSummary } from "@/lib/hooks/use-settlement-summary";
import { settlementsHref } from "@/lib/settlements/search";
import type { SettlementBucket } from "@/lib/types";
import { RECORD_LINK } from "@/lib/ui/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const copy = CARRIER_COPY.pay;
const DAY_LABEL = "EEE d MMM";

export default function CarrierPayOutlook() {
    const query = useSettlementSummary();
    const summary = query.data;

    if (!summary) {
        return (
            <Panel label={copy.title}>
                {query.isError ? <SectionFailure label={copy.title} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} /> : <Skeleton lines={3} />}
            </Panel>
        );
    }

    const base = appRoutes.settlements();
    const amount = ({ amountCents }: SettlementBucket) => (amountCents === null ? null : formatMoney(amountCents, summary.currency));
    const rows = [
        ...summary.upcoming.map((day) => ({
            key: day.date,
            term: format(parseISO(day.date), DAY_LABEL),
            bucket: day,
            tone: "text-text",
            href: settlementsHref(base, { tab: "scheduled", from: day.date, to: day.date, dateField: "expected" }),
        })),
        ...(summary.quickPay.loads > 0 ? [{ key: "quickPay", term: copy.quickPay, bucket: summary.quickPay, tone: "text-text", href: settlementsHref(base, { eligible: true }) }] : []),
        ...(summary.failed.loads > 0
            ? [{ key: "failed", term: pluralize(summary.failed.loads, copy.failed), bucket: summary.failed, tone: "text-signal-danger", href: settlementsHref(base, { tab: "failed" }) }]
            : []),
    ];
    const nothing = rows.length === 0 && summary.awaitingPod === 0;

    return (
        <Panel
            label={copy.title}
            aside={
                <span className="text-text-muted text-xs">
                    <UpdatedAge at={Date.parse(summary.checkedAt)} template={copy.checked} />
                </span>
            }
            footer={
                <p className="text-text-muted text-xs text-pretty">
                    {fillTemplate(copy.timing, { days: String(CARRIER_DASHBOARD.payoutBusinessDays) })}
                    {summary.amountsVisible ? "" : ` ${copy.hidden}`}
                </p>
            }
        >
            {nothing ? <p className="text-text-secondary text-sm">{copy.empty}</p> : null}
            {rows.length > 0 ? (
                <dl className="flex flex-col gap-2 text-sm">
                    {rows.map(({ key, term, bucket, tone, href }) => (
                        <div key={key} className="flex items-baseline justify-between gap-3">
                            <dt className="min-w-0">
                                <Link href={href} className={clsx(RECORD_LINK, "font-sans", tone)}>
                                    {term}
                                </Link>
                            </dt>
                            <dd className="text-text-secondary flex items-baseline gap-2 font-mono text-xs tabular-nums">
                                <span>{pluralize(bucket.loads, copy.loads)}</span>
                                {amount(bucket) ? <span className={clsx("text-sm", tone)}>{amount(bucket)}</span> : null}
                            </dd>
                        </div>
                    ))}
                </dl>
            ) : null}
            {summary.awaitingPod > 0 ? <p className="text-text-secondary text-xs text-pretty">{pluralize(summary.awaitingPod, copy.awaitingPod)}</p> : null}
            {summary.processorDelayedSince ? (
                <p className="text-signal-warning text-xs">
                    <UpdatedAge at={Date.parse(summary.processorDelayedSince)} template={copy.processor} />
                </p>
            ) : null}
        </Panel>
    );
}

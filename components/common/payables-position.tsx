"use client";
import clsx from "clsx";
import { Button as AriaButton } from "react-aria-components";
import Button from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import type { PayablesBucketDto, PayablesDto } from "@/lib/contract/schemas";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import { useInvoiceSummary } from "@/lib/hooks/use-invoice";
import type { InvoiceFilters } from "@/lib/types";
import { FOCUS_RING } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    onFilter: (filters: Partial<InvoiceFilters>) => void;
}

type Bucket = "outstanding" | "dueSoon" | "overdue" | "disputed";

const { position: copy } = INVOICES_COPY;
const BUCKETS: readonly { id: Bucket; filters: Partial<InvoiceFilters> }[] = [
    { id: "outstanding", filters: { status: "open", due: null } },
    { id: "dueSoon", filters: { status: null, due: "week" } },
    { id: "overdue", filters: { status: null, due: "overdue" } },
    { id: "disputed", filters: { status: "disputed", due: null } },
];

const TILE = "border-border flex min-w-0 flex-col gap-1 border-l-2 py-1 pl-3 text-left";

const showLabel = (bucket: PayablesBucketDto, label: string) => fillTemplate(pluralize(bucket.count, copy.show), { label });

export default function PayablesPosition({ onFilter }: Props) {
    const summary = useInvoiceSummary();
    const data: PayablesDto | undefined = summary.data;

    if (summary.isError && !data) {
        return (
            <p role="status" className="text-text-secondary flex flex-wrap items-center gap-2 text-xs">
                {copy.failed}
                <Button tone="link" size="inline" onPress={() => void summary.refetch()}>
                    {copy.retry}
                </Button>
            </p>
        );
    }
    if (!data) return <Skeleton lines={2} className="max-w-3xl" />;
    if (data.invoiced === 0) return <p className="text-text-secondary text-sm">{copy.none}</p>;

    const money = (cents: number) => formatMoney(cents, data.currency);

    return (
        <section aria-label={copy.label} className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-5">
            {BUCKETS.map(({ id, filters }) => {
                const bucket = data[id];
                const label = copy[id];
                const alarming = id === "overdue" && bucket.count > 0;
                return (
                    <AriaButton
                        key={id}
                        aria-label={showLabel(bucket, label.toLowerCase())}
                        onPress={() => onFilter(filters)}
                        className={({ isHovered }) => clsx(TILE, FOCUS_RING, alarming ? "border-error" : isHovered ? "border-text-muted" : undefined, "transition-colors")}
                    >
                        <span className={clsx("haulr-label", alarming ? "text-error" : "text-text-muted")}>{label}</span>
                        <span className="text-text font-mono text-2xl tracking-tight tabular-nums">{money(bucket.amountCents)}</span>
                        <span className="text-text-secondary text-xs">{id === "disputed" && bucket.count > 0 ? copy.disputedNote : pluralize(bucket.count, copy.count)}</span>
                    </AriaButton>
                );
            })}
            <div role="group" aria-label={copy.credit} className={TILE}>
                <span className="haulr-label text-text-muted">{copy.credit}</span>
                <span className="text-text font-mono text-2xl tracking-tight tabular-nums">{money(data.creditUsedCents)}</span>
                <span className="text-text-secondary text-xs">{fillTemplate(copy.creditOf, { used: money(data.creditUsedCents), limit: money(data.creditLimitCents) })}</span>
            </div>
        </section>
    );
}

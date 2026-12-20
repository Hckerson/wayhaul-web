"use client";
import Link from "next/link";
import { useState } from "react";
import ClaimFilters from "@/components/common/claim-filters";
import ClaimsTable from "@/components/common/claims-table";
import Panel from "@/components/ui/panel";
import { appRoutes } from "@/lib/app-routes";
import { invoiceListHref } from "@/lib/billing/invoice-list";
import { CLAIMS } from "@/lib/claims/constants";
import { NO_CLAIM_FILTERS } from "@/lib/claims/filters";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { useClaims } from "@/lib/hooks/use-claims";
import { useInvoiceList } from "@/lib/hooks/use-invoice";
import type { ClaimFilters as Filters } from "@/lib/types";
import { RECORD_LINK } from "@/lib/ui/constants";
import { pluralize } from "@/lib/utils/plural";

const copy = FINANCE_COPY.disputes;
const WAITING: Filters = { ...NO_CLAIM_FILTERS, turn: "mine" };

export default function FinanceDisputes() {
    const [filters, setFilters] = useState(WAITING);
    const [limit, setLimit] = useState<number>(CLAIMS.pageSize);
    const query = useClaims({ status: filters.status ?? undefined, type: filters.type ?? undefined, turn: filters.turn ?? undefined, load: filters.load ?? undefined, limit });
    const disputed = useInvoiceList({ status: "disputed" });
    const invoices = disputed.data?.pages[0]?.total;
    const list = query.data;

    const apply = (next: Filters) => {
        setFilters(next);
        setLimit(CLAIMS.pageSize);
    };

    return (
        <Panel label={copy.label}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="text-text-secondary max-w-prose text-sm">{copy.intro}</p>
                <div className="flex items-center gap-4 text-sm">
                    {invoices === undefined ? null : invoices === 0 ? (
                        <span className="text-text-muted">{copy.noInvoices}</span>
                    ) : (
                        <Link href={invoiceListHref({ status: "disputed" })} className={RECORD_LINK}>
                            {pluralize(invoices, copy.invoices)}
                        </Link>
                    )}
                    <Link href={appRoutes.claims()} className={RECORD_LINK}>
                        {copy.all}
                    </Link>
                </div>
            </div>
            <ClaimsTable
                rows={list?.items ?? []}
                total={list?.total}
                loading={query.isPending || (query.isPlaceholderData && query.isFetching)}
                failed={query.isError && !list}
                onRetry={() => void query.refetch()}
                hasMore={Boolean(list?.nextCursor)}
                loadingMore={query.isFetching && !query.isPending}
                onLoadMore={() => setLimit(limit + CLAIMS.pageSize)}
                tools={<ClaimFilters filters={filters} showTurn onChange={apply} />}
                empty={<p className="text-text-secondary text-sm">{copy.empty}</p>}
            />
        </Panel>
    );
}

"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ClaimFilters from "@/components/common/claim-filters";
import ClaimWaiting from "@/components/common/claim-waiting";
import ClaimsTable from "@/components/common/claims-table";
import Button from "@/components/ui/button";
import { CLAIMS } from "@/lib/claims/constants";
import { claimsHref, filtered, NO_CLAIM_FILTERS } from "@/lib/claims/filters";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { useClaims } from "@/lib/hooks/use-claims";
import type { ClaimFilters as Filters } from "@/lib/types";

interface Props {
    initialFilters: Filters;
    adjusted: boolean;
    acts: boolean;
}

const copy = CLAIMS_COPY.list;

export default function ClaimsBoard({ initialFilters, adjusted, acts }: Props) {
    const router = useRouter();
    const [filters, setFilters] = useState(initialFilters);
    const [limit, setLimit] = useState<number>(CLAIMS.pageSize);
    const query = useClaims({ status: filters.status ?? undefined, type: filters.type ?? undefined, turn: filters.turn ?? undefined, load: filters.load ?? undefined, limit });
    const list = query.data;

    const apply = (next: Filters) => {
        setFilters(next);
        setLimit(CLAIMS.pageSize);
        router.replace(claimsHref(next), { scroll: false });
    };

    const empty = filtered(filters) ? (
        <div className="flex flex-col items-start gap-2">
            <p className="text-text-secondary text-sm">{copy.emptyFiltered}</p>
            <Button tone="ghost" size="sm" onPress={() => apply(NO_CLAIM_FILTERS)}>
                {copy.clear}
            </Button>
        </div>
    ) : (
        <p className="text-text-secondary max-w-prose text-sm text-pretty">{copy.emptyNone}</p>
    );

    return (
        <div className="flex flex-col gap-4">
            {adjusted ? (
                <p role="status" className="text-signal-warning text-xs">
                    {copy.adjusted}
                </p>
            ) : null}
            {acts ? <ClaimWaiting /> : null}
            <ClaimsTable
                rows={list?.items ?? []}
                total={list?.total}
                loading={query.isPending || (query.isPlaceholderData && query.isFetching)}
                failed={query.isError && !list}
                onRetry={() => void query.refetch()}
                hasMore={Boolean(list?.nextCursor)}
                loadingMore={query.isFetching && !query.isPending}
                onLoadMore={() => setLimit(limit + CLAIMS.pageSize)}
                tools={<ClaimFilters key={filters.load ?? ""} filters={filters} showTurn={acts} onChange={apply} />}
                empty={empty}
            />
        </div>
    );
}

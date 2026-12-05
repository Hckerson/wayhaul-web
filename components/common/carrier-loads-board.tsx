"use client";
import { useEffect, useState } from "react";
import CarrierLoadsEmpty from "@/components/common/carrier-loads-empty";
import CarrierLoadsFilterPanel from "@/components/common/carrier-loads-filter-panel";
import CarrierLoadsTable from "@/components/common/carrier-loads-table";
import CarrierLoadsTools from "@/components/common/carrier-loads-tools";
import ShipmentsChips from "@/components/common/shipments-chips";
import Tabs from "@/components/ui/tabs";
import { carrierChips, withoutCarrierFilter } from "@/lib/carrier/load-search";
import { CARRIER_LOAD_STAGES, carrierListParams, carrierLoadsQuery, carrierPanelCount, carrierRefinements, carrierStageCount, NO_CARRIER_FILTERS } from "@/lib/carrier/loads";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { useDebouncedSearch } from "@/lib/hooks/use-debounced-search";
import { useLoadFacets } from "@/lib/hooks/use-load-facets";
import { useLoadList } from "@/lib/hooks/use-load-list";
import { useLoadCounts } from "@/lib/hooks/use-loads";
import { useWide } from "@/lib/hooks/use-wide";
import { QUICK_FIND } from "@/lib/loads/constants";
import { loadSort, tableSort } from "@/lib/loads/shipments";
import type { CarrierLoadFilters, CarrierLoadParam } from "@/lib/types";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    initial: CarrierLoadFilters;
    reset: readonly CarrierLoadParam[];
}

const copy = CARRIER_LOADS_COPY;

export default function CarrierLoadsBoard({ initial, reset }: Props) {
    const [filters, setFilters] = useState(initial);
    const [panel, setPanel] = useState({ open: false, key: 0 });
    const [dropped, setDropped] = useState(reset.length > 0);
    const { search, setSearch, debouncedSearch } = useDebouncedSearch(initial.q, QUICK_FIND.debounceMs);
    const applied: CarrierLoadFilters = { ...filters, q: debouncedSearch.trim() };
    const list = useLoadList(carrierListParams(applied));
    const counts = useLoadCounts();
    const facets = useLoadFacets();
    const wide = useWide();
    const query = carrierLoadsQuery(applied);
    const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
    const total = list.data?.pages[0]?.total;
    const tabs = CARRIER_LOAD_STAGES.map((id) => ({ id, label: copy.stages[id], count: counts.data ? carrierStageCount(id, counts.data) : undefined }));

    useEffect(() => {
        window.history.replaceState(null, "", `${window.location.pathname}${query}`);
    }, [query]);

    const change = (next: Partial<CarrierLoadFilters>) => {
        setFilters((current) => ({ ...current, ...next }));
        setDropped(false);
    };
    const clear = (keepStage: boolean) => {
        change({ ...NO_CARRIER_FILTERS, stage: keepStage ? filters.stage : NO_CARRIER_FILTERS.stage, sort: filters.sort });
        setSearch("");
    };

    return (
        <div className="flex flex-col gap-3">
            <CarrierLoadsTools search={search} onSearch={setSearch} more={carrierPanelCount(filters)} onMore={() => setPanel((current) => ({ open: true, key: current.key + 1 }))} />
            <ShipmentsChips applied={carrierChips(filters, facets.data?.shippers ?? [], facets.data?.drivers ?? [])} onRemove={(id) => change(withoutCarrierFilter(id))} onClear={() => clear(true)} />
            {dropped ? (
                <p role="status" className="border-signal-info-edge bg-signal-info-wash text-signal-info border px-3 py-2 text-xs">
                    {copy.reset}
                </p>
            ) : null}
            <Tabs tabs={tabs} selected={filters.stage} onSelect={(id) => change({ stage: CARRIER_LOAD_STAGES.find((stage) => stage === id) ?? "all" })} label={copy.stagesLabel}>
                {() => (
                    <CarrierLoadsTable
                        rows={rows}
                        total={total}
                        updatedAt={list.dataUpdatedAt}
                        loading={list.isPending || list.isPlaceholderData}
                        failed={list.isError}
                        onRetry={() => void list.refetch()}
                        sort={tableSort(filters.sort)}
                        onSortChange={(sort) => change({ sort: loadSort(sort) })}
                        hasMore={list.hasNextPage}
                        loadingMore={list.isFetchingNextPage}
                        onLoadMore={() => void list.fetchNextPage()}
                        empty={<CarrierLoadsEmpty filters={carrierRefinements(applied) + Number(applied.stage !== "all")} onClear={() => clear(false)} />}
                    />
                )}
            </Tabs>
            <CarrierLoadsFilterPanel
                key={panel.key}
                isOpen={panel.open}
                onOpenChange={(isOpen) => setPanel((current) => ({ ...current, open: isOpen }))}
                filters={filters}
                facets={facets.data}
                wide={wide}
                onApply={change}
            />
            <p role="status" className="sr-only">
                {total === undefined ? "" : pluralize(total, copy.results)}
            </p>
        </div>
    );
}

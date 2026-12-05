"use client";
import { useEffect, useState } from "react";
import QuickPayDialog from "@/components/common/quick-pay-dialog";
import RemittanceDialog from "@/components/common/remittance-dialog";
import SettlementTotals from "@/components/common/settlement-totals";
import SettlementsEmpty from "@/components/common/settlements-empty";
import SettlementsFilterPanel from "@/components/common/settlements-filter-panel";
import SettlementsTable from "@/components/common/settlements-table";
import SettlementsTools from "@/components/common/settlements-tools";
import ShipmentsChips from "@/components/common/shipments-chips";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { useSession } from "@/components/providers/session-provider";
import Tabs from "@/components/ui/tabs";
import { hasAnyRole } from "@/lib/auth/roles";
import type { QuickPayOutcomeDto } from "@/lib/contract/schemas";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { useDebouncedSearch } from "@/lib/hooks/use-debounced-search";
import { useLoadFacets } from "@/lib/hooks/use-load-facets";
import { useSettlements } from "@/lib/hooks/use-settlements";
import { useWide } from "@/lib/hooks/use-wide";
import { CURRENCY, QUICK_FIND } from "@/lib/loads/constants";
import { SETTLEMENT_TABS } from "@/lib/settlements/constants";
import { NO_SETTLEMENT_FILTERS, settlementChips, settlementListParams, settlementPanelCount, settlementRefinements, settlementsQuery, withoutSettlementFilter } from "@/lib/settlements/search";
import { arrivalText, settlementSort, settlementTableSort } from "@/lib/settlements/view";
import type { SettlementFilters, SettlementParam } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    initial: SettlementFilters;
    reset: readonly SettlementParam[];
}

const copy = SETTLEMENTS_COPY;

const outcomeText = ({ requested, skipped }: QuickPayOutcomeDto, currency: string) => {
    const net = formatMoney(requested.reduce((sum, item) => sum + item.netCents, 0), currency);
    const done = requested.length > 0 ? fillTemplate(pluralize(requested.length, copy.quickPay.requested), { net, time: arrivalText(requested[0].arrivesBy) }) : "";
    return [done, ...skipped.map((item) => fillTemplate(copy.quickPay.skippedNamed, { load: item.loadId, reason: copy.reasons[item.reason] }))].filter(Boolean).join(" ");
};

export default function SettlementsBoard({ initial, reset }: Props) {
    const [filters, setFilters] = useState(initial);
    const [panel, setPanel] = useState({ open: false, key: 0 });
    const [dropped, setDropped] = useState(reset.length > 0);
    const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
    const [open, setOpen] = useState<string | null>(null);
    const [paying, setPaying] = useState<readonly string[] | null>(null);
    const [bundling, setBundling] = useState<readonly string[] | null>(null);
    const [outcome, setOutcome] = useState<string | null>(null);
    const { search, setSearch, debouncedSearch } = useDebouncedSearch(initial.load, QUICK_FIND.debounceMs);
    const applied: SettlementFilters = { ...filters, load: debouncedSearch.trim() };
    const list = useSettlements(settlementListParams(applied));
    const facets = useLoadFacets();
    const wide = useWide();
    const announce = useAnnounce();
    const admin = hasAnyRole(useSession()?.roles ?? [], ["carrier.admin"]);
    const query = settlementsQuery(applied);
    const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
    const total = list.data?.pages[0]?.total;

    useEffect(() => {
        window.history.replaceState(null, "", `${window.location.pathname}${query}`);
    }, [query]);

    const change = (next: Partial<SettlementFilters>) => {
        setFilters((current) => ({ ...current, ...next }));
        setDropped(false);
        setPicked(new Set());
        if (next.load !== undefined) setSearch(next.load);
    };
    const clear = (keepTab: boolean) => change({ ...NO_SETTLEMENT_FILTERS, tab: keepTab ? filters.tab : NO_SETTLEMENT_FILTERS.tab, sort: filters.sort });

    const paid = (result: QuickPayOutcomeDto) => {
        const text = outcomeText(result, CURRENCY);
        setPaying(null);
        setPicked(new Set());
        setOutcome(text);
        announce({ message: text });
    };

    return (
        <div className="flex flex-col gap-4">
            <SettlementTotals onFilter={change} />
            <div className="flex flex-col gap-3">
                <SettlementsTools
                    search={search}
                    onSearch={setSearch}
                    eligible={filters.eligible}
                    onEligible={(eligible) => change({ eligible })}
                    more={settlementPanelCount(filters)}
                    onMore={() => setPanel((current) => ({ open: true, key: current.key + 1 }))}
                />
                <ShipmentsChips applied={settlementChips(applied, facets.data?.shippers ?? [])} onRemove={(id) => change(withoutSettlementFilter(id))} onClear={() => clear(true)} />
                {dropped ? <p className="border-signal-info-edge bg-signal-info-wash text-signal-info border px-3 py-2 text-xs">{copy.reset}</p> : null}
                {outcome ? <p className="border-signal-success-edge bg-signal-success-wash text-text border px-3 py-2 text-xs text-pretty">{outcome}</p> : null}
                <Tabs tabs={SETTLEMENT_TABS.map((id) => ({ id, label: copy.tabs[id] }))} selected={filters.tab} onSelect={(id) => change({ tab: SETTLEMENT_TABS.find((tab) => tab === id) ?? "all" })} label={copy.tabsLabel}>
                    {() => (
                        <SettlementsTable
                            rows={rows}
                            total={total}
                            updatedAt={list.dataUpdatedAt}
                            loading={list.isPending || list.isPlaceholderData}
                            failed={list.isError}
                            onRetry={() => void list.refetch()}
                            sort={settlementTableSort(filters.sort)}
                            onSortChange={(sort) => change({ sort: settlementSort(sort) })}
                            hasMore={list.hasNextPage}
                            loadingMore={list.isFetchingNextPage}
                            onLoadMore={() => void list.fetchNextPage()}
                            empty={<SettlementsEmpty filters={settlementRefinements(applied) + Number(applied.tab !== "all")} onClear={() => clear(false)} />}
                            admin={admin}
                            picked={picked}
                            onPick={setPicked}
                            open={open}
                            onOpen={setOpen}
                            onQuickPay={setPaying}
                            onRemittances={setBundling}
                        />
                    )}
                </Tabs>
            </div>
            <SettlementsFilterPanel
                key={panel.key}
                isOpen={panel.open}
                onOpenChange={(isOpen) => setPanel((current) => ({ ...current, open: isOpen }))}
                filters={filters}
                shippers={facets.data?.shippers}
                wide={wide}
                onApply={change}
            />
            {paying ? <QuickPayDialog settlementIds={paying} onClose={() => setPaying(null)} onDone={paid} /> : null}
            {bundling ? <RemittanceDialog settlementIds={bundling} onClose={() => setBundling(null)} /> : null}
            <p role="status" className="sr-only">
                {total === undefined ? "" : pluralize(total, copy.results)}
            </p>
        </div>
    );
}

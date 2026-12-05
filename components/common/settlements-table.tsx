"use client";
import type { ReactNode } from "react";
import { Download, Flash, Launch, View } from "@carbon/icons-react";
import SettlementBreakdown from "@/components/common/settlement-breakdown";
import { settlementColumns } from "@/components/common/settlement-columns";
import UpdatedAge from "@/components/common/updated-age";
import Button from "@/components/ui/button";
import DataTable from "@/components/ui/data-table";
import Pagination from "@/components/ui/pagination";
import { appRoutes } from "@/lib/app-routes";
import type { SettlementRowDto } from "@/lib/contract/schemas";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { useCurrentPath } from "@/lib/hooks/use-current-path";
import { withBack } from "@/lib/navigation/back";
import type { MenuEntry, TableSort } from "@/lib/types";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    rows: readonly SettlementRowDto[];
    total?: number;
    updatedAt: number;
    loading: boolean;
    failed: boolean;
    onRetry: () => void;
    sort?: TableSort;
    onSortChange: (sort: TableSort) => void;
    hasMore: boolean;
    loadingMore: boolean;
    onLoadMore: () => void;
    empty: ReactNode;
    admin: boolean;
    picked: ReadonlySet<string>;
    onPick: (keys: ReadonlySet<string>) => void;
    open: string | null;
    onOpen: (key: string | null) => void;
    onQuickPay: (ids: readonly string[]) => void;
    onRemittances: (ids: readonly string[]) => void;
}

const { menu, bulk } = SETTLEMENTS_COPY;

export default function SettlementsTable(props: Props) {
    const { rows, total, updatedAt, loading, failed, onRetry, sort, onSortChange, hasMore, loadingMore, onLoadMore, empty } = props;
    const { admin, picked, onPick, open, onOpen, onQuickPay, onRemittances } = props;
    const back = useCurrentPath();

    const items = (row: SettlementRowDto): readonly MenuEntry[] => [
        { id: "breakdown", label: menu.breakdown, icon: View },
        ...(admin && row.quickPay.eligible ? [{ id: "quickPay", label: menu.quickPay, icon: Flash }] : []),
        ...(admin ? [{ id: "remittance", label: menu.remittance, icon: Download }] : []),
        { id: "open", label: menu.open, icon: Launch, href: withBack(appRoutes.load(row.loadId), back) },
    ];

    const act = (row: SettlementRowDto, action: string) => {
        if (action === "breakdown") onOpen(open === row.id ? null : row.id);
        if (action === "quickPay") onQuickPay([row.id]);
        if (action === "remittance") onRemittances([row.id]);
    };

    const eligible = (keys: ReadonlySet<string>) => rows.filter((row) => keys.has(row.id) && row.quickPay.eligible).map((row) => row.id);

    return (
        <DataTable
            caption={SETTLEMENTS_COPY.caption}
            count={total}
            note={<UpdatedAge at={updatedAt} template={SETTLEMENTS_COPY.updated} />}
            columns={settlementColumns(back)}
            rows={rows}
            rowKey={(row) => row.id}
            rowLabel={(row) => row.loadId}
            rowSignature={(row) => `${row.status}:${row.netCents ?? ""}`}
            sort={sort}
            onSortChange={onSortChange}
            selection={
                admin
                    ? {
                          keys: picked,
                          onChange: onPick,
                          actions: (keys) => (
                              <span className="flex flex-wrap items-center gap-2">
                                  <span className="text-text-secondary text-xs">{pluralize(keys.size, bulk.selected)}</span>
                                  <Button size="sm" icon={Flash} disabledReason={eligible(keys).length === 0 ? SETTLEMENTS_COPY.quickPay.none : undefined} onPress={() => onQuickPay(eligible(keys))}>
                                      {bulk.quickPay}
                                  </Button>
                                  <Button tone="outline" size="sm" icon={Download} onPress={() => onRemittances([...keys])}>
                                      {bulk.remittances}
                                  </Button>
                              </span>
                          ),
                      }
                    : undefined
            }
            menu={{ items, onAction: act }}
            preview={{ open, onOpen, render: (row) => <SettlementBreakdown settlementId={row.id} /> }}
            loading={loading}
            failed={failed}
            onRetry={onRetry}
            empty={empty}
            footer={rows.length > 0 ? <Pagination mode="more" shown={rows.length} total={total} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={onLoadMore} /> : undefined}
        />
    );
}

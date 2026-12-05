"use client";
import { useState, type ReactNode } from "react";
import { Copy, Launch, UserFollow } from "@carbon/icons-react";
import AssignmentDialog from "@/components/common/assignment-dialog";
import { carrierLoadColumns } from "@/components/common/carrier-load-columns";
import ShipmentActionDialog from "@/components/common/shipment-action-dialog";
import UpdatedAge from "@/components/common/updated-age";
import { useSession } from "@/components/providers/session-provider";
import DataTable from "@/components/ui/data-table";
import Pagination from "@/components/ui/pagination";
import { appRoutes } from "@/lib/app-routes";
import { can } from "@/lib/auth/capabilities";
import type { LoadSummaryDto } from "@/lib/contract/schemas";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { MOVABLE_STATUSES } from "@/lib/fleet/constants";
import { useCurrentPath } from "@/lib/hooks/use-current-path";
import { stepKey, useRowSteps } from "@/lib/hooks/use-row-steps";
import { withBack } from "@/lib/navigation/back";
import type { MenuEntry, TableSort } from "@/lib/types";

interface Props {
    rows: readonly LoadSummaryDto[];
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
}

const { menu } = CARRIER_LOADS_COPY;
const ASSIGN = "assign";

const movable = (row: LoadSummaryDto) => MOVABLE_STATUSES.some((status) => status === row.status);

export default function CarrierLoadsTable(props: Props) {
    const { rows, total, updatedAt, loading, failed, onRetry, sort, onSortChange, hasMore, loadingMore, onLoadMore, empty } = props;
    const roles = useSession()?.roles ?? [];
    const steps = useRowSteps(roles);
    const back = useCurrentPath();
    const assigner = can(roles, "assignLoad");
    const [assigning, setAssigning] = useState<string | null>(null);

    const standing = (row: LoadSummaryDto): MenuEntry[] => [
        ...(assigner && movable(row) ? [{ id: ASSIGN, label: row.assignment ? menu.reassign : menu.assign, icon: UserFollow }] : []),
        { id: "open", label: menu.open, icon: Launch, href: withBack(appRoutes.load(row.id), back) },
        { id: "copy", label: menu.copy, icon: Copy },
    ];

    const items = (row: LoadSummaryDto): readonly MenuEntry[] => {
        if (row.id !== steps.menuFor) return standing(row);
        if (!steps.loaded) return [{ id: "loading", label: menu.loading, pending: true }, ...standing(row)];
        return [...steps.steps.map((step) => ({ id: stepKey(step), label: step.label, destructive: step.destructive })), ...standing(row)];
    };

    const act = (row: LoadSummaryDto, action: string) => {
        if (action === ASSIGN) setAssigning(row.id);
        if (action === "copy") navigator.clipboard.writeText(row.id).catch(() => undefined);
        steps.choose(action);
    };

    return (
        <>
            <DataTable
                caption={CARRIER_LOADS_COPY.caption}
                count={total}
                note={<UpdatedAge at={updatedAt} template={CARRIER_LOADS_COPY.updated} />}
                columns={carrierLoadColumns(updatedAt, back)}
                rows={rows}
                rowKey={(row) => row.id}
                rowSignature={(row) => `${row.status}:${row.assignment?.driverId ?? ""}:${row.lastPositionAt ?? ""}`}
                sort={sort}
                onSortChange={onSortChange}
                menu={{ items, onAction: act, onOpenChange: (row, isOpen) => (isOpen ? steps.open(row.id) : undefined) }}
                loading={loading}
                failed={failed}
                onRetry={onRetry}
                empty={empty}
                footer={rows.length > 0 ? <Pagination mode="more" shown={rows.length} total={total} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={onLoadMore} /> : undefined}
            />
            {steps.loaded ? <ShipmentActionDialog key={steps.chosen ? stepKey(steps.chosen) : "closed"} load={steps.loaded} action={steps.chosen} onClose={steps.dismiss} /> : null}
            {assigning ? <AssignmentDialog target={{ loadId: assigning }} onClose={() => setAssigning(null)} /> : null}
        </>
    );
}

"use client";
import { useEffect, useState } from "react";
import { Add, Edit } from "@carbon/icons-react";
import FacilityEditor from "@/components/common/facility-editor";
import { facilityColumns } from "@/components/common/facility-columns";
import Button from "@/components/ui/button";
import Combobox from "@/components/ui/combobox";
import DataTable from "@/components/ui/data-table";
import SegmentedControl from "@/components/ui/segmented-control";
import Switch from "@/components/ui/switch";
import { FACILITIES_COPY } from "@/lib/data/facilities/copy";
import { facilitiesQuery, facilityListParams, NO_FACILITY_FILTERS } from "@/lib/facilities/search";
import { useFacilities } from "@/lib/hooks/use-facilities";
import { useNow } from "@/lib/hooks/use-now";
import type { FacilityFilters } from "@/lib/types";

interface Props {
    initial: FacilityFilters;
    reset: boolean;
}

const copy = FACILITIES_COPY;
const TYPE_OPTIONS = [
    { value: "all", label: copy.filters.anyType },
    { value: "pickup", label: copy.types.pickup },
    { value: "delivery", label: copy.types.delivery },
] as const;

export default function FacilitiesBoard({ initial, reset }: Props) {
    const [filters, setFilters] = useState(initial);
    const [dropped, setDropped] = useState(reset);
    const [editing, setEditing] = useState<{ facilityId: string | null; key: number } | null>(null);
    const list = useFacilities(facilityListParams(filters));
    const everything = useFacilities();
    const now = useNow();
    const query = facilitiesQuery(filters);
    const cities = [...new Set((everything.data ?? []).map((facility) => facility.city))].sort((first, second) => first.localeCompare(second));
    const filtered = filters.type !== null || filters.city !== null || filters.archived;
    const open = (facilityId: string | null) => setEditing((current) => ({ facilityId, key: (current?.key ?? 0) + 1 }));

    useEffect(() => {
        window.history.replaceState(null, "", `${window.location.pathname}${query}`);
    }, [query]);

    const change = (next: Partial<FacilityFilters>) => {
        setFilters((current) => ({ ...current, ...next }));
        setDropped(false);
    };

    const tools = (
        <div role="group" aria-label={copy.filters.label} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <SegmentedControl label={copy.filters.type} options={TYPE_OPTIONS} value={filters.type ?? "all"} onChange={(value) => change({ type: value === "all" ? null : value })} size="sm" />
            <div className="w-full sm:w-52">
                <Combobox label={copy.filters.city} placeholder={copy.filters.anyCity} options={cities.map((city) => ({ value: city, label: city }))} value={filters.city} onChange={(city) => change({ city })} size="sm" />
            </div>
            <Switch label={copy.filters.archived} isSelected={filters.archived} onChange={(archived) => change({ archived })} size="sm" />
            <Button size="sm" icon={Add} className="sm:ml-auto" onPress={() => open(null)}>
                {copy.add}
            </Button>
        </div>
    );

    const empty = filtered ? (
        <span className="flex flex-wrap items-center justify-between gap-3">
            <span>{copy.empty.filtered}</span>
            <Button tone="outline" size="sm" onPress={() => change(NO_FACILITY_FILTERS)}>
                {copy.empty.clear}
            </Button>
        </span>
    ) : (
        <span className="text-pretty">{copy.empty.none}</span>
    );

    return (
        <div className="flex flex-col gap-3">
            {dropped ? <p className="border-signal-info-edge bg-signal-info-wash text-signal-info border px-3 py-2 text-xs">{copy.reset}</p> : null}
            <DataTable
                caption={copy.caption}
                count={list.data?.length}
                tools={tools}
                columns={facilityColumns(now ?? 0)}
                rows={list.data ?? []}
                rowKey={(row) => row.id}
                rowLabel={(row) => row.name}
                menu={{ items: () => [{ id: "edit", label: copy.menu.edit, icon: Edit }], onAction: (row) => open(row.id) }}
                loading={list.isPending || list.isPlaceholderData}
                failed={list.isError}
                onRetry={() => void list.refetch()}
                empty={empty}
            />
            {editing ? <FacilityEditor key={editing.key} facilityId={editing.facilityId} onClose={() => setEditing(null)} /> : null}
        </div>
    );
}

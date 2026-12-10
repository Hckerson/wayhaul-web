import StatusLabel from "@/components/ui/status-label";
import type { FacilityOptionDto } from "@/lib/contract/schemas";
import { FACILITIES_COPY } from "@/lib/data/facilities/copy";
import { optionLabel, todayText } from "@/lib/facilities/view";
import { zoneLabel } from "@/lib/utils/date-value";
import type { TableColumn } from "@/lib/types";

const copy = FACILITIES_COPY;

export const facilityColumns = (now: number): readonly TableColumn<FacilityOptionDto>[] => [
    {
        key: "name",
        label: copy.columns.name,
        rowHeader: true,
        cell: (row) => (
            <span className="flex flex-col items-start gap-1">
                <span className="text-text font-medium">{row.name}</span>
                {row.archived ? <StatusLabel label={copy.archivedLabel} tone="muted" /> : null}
                {row.geocode === "manual" ? <StatusLabel label={copy.manualPin} tone="warning" /> : null}
            </span>
        ),
    },
    { key: "address", label: copy.columns.address, phone: "hidden", cell: (row) => <span className="text-text-secondary text-xs">{optionLabel(row)}</span> },
    { key: "type", label: copy.columns.type, width: "10rem", phone: "aside", cell: (row) => copy.types[row.facilityType] },
    { key: "hours", label: copy.columns.hours, width: "9rem", cell: (row) => <span className="font-mono text-xs tabular-nums">{todayText(row, now)}</span> },
    { key: "zone", label: copy.columns.zone, width: "6rem", phone: "hidden", cell: (row) => zoneLabel(row.timeZone) },
];

import { format } from "date-fns";
import BidReliability from "@/components/common/bid-reliability";
import StatusLabel from "@/components/ui/status-label";
import type { PreferredCarrierDto } from "@/lib/contract/schemas";
import { PREFERRED_COPY } from "@/lib/data/tenders/copy";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import type { TableColumn } from "@/lib/types";

const copy = PREFERRED_COPY;
const DAY_LABEL = "d MMM yyyy";

export const preferredCarrierColumns: readonly TableColumn<PreferredCarrierDto>[] = [
    { key: "carrier", label: copy.columns.carrier, rowHeader: true, cell: (row) => <span className="text-text font-medium">{row.carrier.name}</span> },
    { key: "record", label: copy.columns.record, width: "14rem", phone: "hidden", cell: (row) => <BidReliability scorecard={row.scorecard} /> },
    {
        key: "eligibility",
        label: copy.columns.eligibility,
        width: "14rem",
        phone: "aside",
        cell: (row) => (
            <span className="flex flex-col items-start gap-1">
                <StatusLabel label={row.eligible ? copy.eligible : copy.ineligible} tone={row.eligible ? "success" : "warning"} />
                {row.ineligibleReason ? <span className="text-text-secondary text-xs text-pretty">{row.ineligibleReason}</span> : null}
            </span>
        ),
    },
    { key: "lanes", label: copy.columns.lanes, width: "7rem", cell: (row) => (row.lanes > 0 ? pluralize(row.lanes, copy.lanes) : <span className="text-text-muted">{copy.noLanes}</span>) },
    {
        key: "added",
        label: copy.columns.added,
        width: "11rem",
        phone: "hidden",
        cell: (row) => <span className="text-text-secondary text-xs">{fillTemplate(copy.added, { date: format(Date.parse(row.addedAt), DAY_LABEL), name: row.addedBy ?? "" })}</span>,
    },
];

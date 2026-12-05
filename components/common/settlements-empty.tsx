import Button from "@/components/ui/button";
import { CARRIER_DASHBOARD } from "@/lib/carrier/constants";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    filters: number;
    onClear: () => void;
}

const { empty } = SETTLEMENTS_COPY;

export default function SettlementsEmpty({ filters, onClear }: Props) {
    return (
        <span className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-pretty">{filters > 0 ? pluralize(filters, empty.filtered) : fillTemplate(empty.none, { days: String(CARRIER_DASHBOARD.payoutBusinessDays) })}</span>
            {filters > 0 ? (
                <Button tone="outline" size="sm" onPress={onClear}>
                    {empty.clear}
                </Button>
            ) : null}
        </span>
    );
}

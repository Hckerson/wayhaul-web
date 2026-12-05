import { Search } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    filters: number;
    onClear: () => void;
}

const { empty } = CARRIER_LOADS_COPY;

export default function CarrierLoadsEmpty({ filters, onClear }: Props) {
    return (
        <span className="flex flex-wrap items-center justify-between gap-3">
            <span>{filters > 0 ? pluralize(filters, empty.filtered) : empty.none}</span>
            {filters > 0 ? (
                <Button tone="outline" size="sm" onPress={onClear}>
                    {empty.clear}
                </Button>
            ) : (
                <ButtonLink href={appRoutes.loadBoard()} tone="outline" size="sm" icon={Search}>
                    {empty.board}
                </ButtonLink>
            )}
        </span>
    );
}

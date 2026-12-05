"use client";
import { Filter } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import CountBadge from "@/components/ui/count-badge";
import SearchField from "@/components/ui/search-field";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    search: string;
    onSearch: (value: string) => void;
    more: number;
    onMore: () => void;
}

const copy = CARRIER_LOADS_COPY;

export default function CarrierLoadsTools({ search, onSearch, more, onMore }: Props) {
    return (
        <div role="group" aria-label={copy.filters} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="w-full sm:w-72">
                <SearchField label={copy.search.label} placeholder={copy.search.placeholder} value={search} onChange={onSearch} />
            </div>
            <Button tone="outline" icon={Filter} onPress={onMore}>
                {copy.more}
                {more > 0 ? <CountBadge value={more} label={pluralize(more, copy.moreCount)} className="ml-1" /> : null}
            </Button>
        </div>
    );
}

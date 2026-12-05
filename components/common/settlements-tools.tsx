"use client";
import { Filter } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import CountBadge from "@/components/ui/count-badge";
import SearchField from "@/components/ui/search-field";
import Switch from "@/components/ui/switch";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    search: string;
    onSearch: (value: string) => void;
    eligible: boolean;
    onEligible: (eligible: boolean) => void;
    more: number;
    onMore: () => void;
}

const copy = SETTLEMENTS_COPY;

export default function SettlementsTools({ search, onSearch, eligible, onEligible, more, onMore }: Props) {
    return (
        <div role="group" aria-label={copy.filters} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="w-full sm:w-64">
                <SearchField label={copy.search.label} placeholder={copy.search.placeholder} value={search} onChange={onSearch} />
            </div>
            <Switch label={copy.eligibleOnly} isSelected={eligible} onChange={onEligible} size="sm" />
            <Button tone="outline" icon={Filter} onPress={onMore}>
                {copy.more}
                {more > 0 ? <CountBadge value={more} label={pluralize(more, copy.moreCount)} className="ml-1" /> : null}
            </Button>
        </div>
    );
}

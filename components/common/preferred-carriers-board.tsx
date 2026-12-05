"use client";
import PreferredRoster from "@/components/common/preferred-roster";
import TenderRules from "@/components/common/tender-rules";
import type { FleetPlaceDto } from "@/lib/contract/schemas";
import { usePreferredCarriers } from "@/lib/hooks/use-preferred-carriers";
import { useTenderRules } from "@/lib/hooks/use-tender-rules";

interface Props {
    admin: boolean;
    places: readonly FleetPlaceDto[];
}

export default function PreferredCarriersBoard({ admin, places }: Props) {
    const roster = usePreferredCarriers();
    const rules = useTenderRules();

    return (
        <div className="flex flex-col gap-4">
            <PreferredRoster admin={admin} rules={rules.data ?? []} />
            <TenderRules admin={admin} roster={roster.data ?? []} places={places} />
        </div>
    );
}

"use client";
import { useState } from "react";
import OpsCoverageRow from "@/components/common/ops-coverage-row";
import OpsLiveState from "@/components/common/ops-live-state";
import OpsRetenderDialog from "@/components/common/ops-retender-dialog";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import Panel from "@/components/ui/panel";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { useCoverageRisk } from "@/lib/hooks/use-exceptions";
import { useNow } from "@/lib/hooks/use-now";
import { OPS_DASHBOARD } from "@/lib/ops/constants";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    canAct: boolean;
    wall: boolean;
}

const copy = OPS_DASHBOARD_COPY.coverage;

export default function OpsCoverageRisk({ canAct, wall }: Props) {
    const query = useCoverageRisk();
    const now = useNow();
    const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
    const [confirming, setConfirming] = useState(false);
    const items = query.data?.pages.flatMap((page) => page.items) ?? [];
    const selectable = canAct && !wall;
    const selected = items.filter((item) => chosen.has(item.loadId));
    const toggle = (loadId: string, on: boolean) => {
        const next = new Set(chosen);
        if (on) next.add(loadId);
        else next.delete(loadId);
        setChosen(next);
    };
    const live = { ...query, data: query.data ? { items, total: query.data.pages[0]?.total ?? 0 } : undefined };

    return (
        <Panel label={copy.label} flush>
            <div className="flex flex-col gap-3 px-4 py-3">
                <p className="text-text-secondary text-xs">{copy.intro}</p>
                <OpsLiveState label={copy.label} query={live} wall={wall}>
                    {({ total }) =>
                        total === 0 ? (
                            <p className="text-text-secondary text-sm">{copy.empty}</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-text text-sm">{pluralize(total, copy.count)}</p>
                                    {selectable ? (
                                        <div className="flex flex-wrap items-center gap-3">
                                            <Checkbox isSelected={selected.length === items.length} isIndeterminate={selected.length > 0 && selected.length < items.length} onChange={(on) => setChosen(new Set(on ? items.map((item) => item.loadId) : []))}>
                                                {copy.selectAll}
                                            </Checkbox>
                                            <span aria-live="polite" className="text-text-muted text-xs">
                                                {selected.length ? pluralize(selected.length, copy.selected) : null}
                                            </span>
                                            <Button tone="outline" size="sm" isDisabled={!selected.length || selected.length > OPS_DASHBOARD.retenderMax} disabledReason={selected.length > OPS_DASHBOARD.retenderMax ? copy.max : undefined} onPress={() => setConfirming(true)}>
                                                {copy.retender}
                                            </Button>
                                        </div>
                                    ) : null}
                                </div>
                                <ul className="divide-border border-border -mx-4 flex flex-col divide-y border-y">
                                    {items.map((item) => (
                                        <OpsCoverageRow key={item.loadId} item={item} now={now} selectable={selectable} selected={chosen.has(item.loadId)} onSelect={(on) => toggle(item.loadId, on)} />
                                    ))}
                                </ul>
                                {query.hasNextPage ? (
                                    <Button tone="ghost" size="sm" className="self-start" pending={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()}>
                                        {copy.more}
                                    </Button>
                                ) : null}
                            </div>
                        )
                    }
                </OpsLiveState>
            </div>
            <OpsRetenderDialog loads={selected} isOpen={confirming} onClose={() => setConfirming(false)} onDone={() => setChosen(new Set())} />
        </Panel>
    );
}

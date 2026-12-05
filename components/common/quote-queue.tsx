"use client";
import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { ListBox } from "react-aria-components";
import QuoteQueueItem from "@/components/common/quote-queue-item";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import HudCorners from "@/components/ui/hud-corners";
import ProgressLine from "@/components/ui/progress-line";
import SegmentedControl from "@/components/ui/segmented-control";
import Select from "@/components/ui/select";
import Toggletip from "@/components/ui/toggletip";
import { TIME_MS } from "@/lib/constants";
import type { QuoteDeskItemDto } from "@/lib/contract/schemas";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import { useNow } from "@/lib/hooks/use-now";
import { QUOTE_DESK, QUOTE_DUE, QUOTE_SHORTCUTS, QUOTE_STATUSES } from "@/lib/ops/constants";
import { filtered, NO_FILTERS } from "@/lib/ops/quote-desk";
import { shortTime, ageOf } from "@/lib/tracking/view";
import type { QuoteDeskFilters } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import { getLocalTimeZone } from "@internationalized/date";

interface Props {
    queue: UseQueryResult<QuoteDeskItemDto[]>;
    filters: QuoteDeskFilters;
    onFilters: (filters: QuoteDeskFilters) => void;
    selected: string | null;
    onSelect: (requestId: string) => void;
    onClaim: () => void;
    onRelease: () => void;
}

const { queue: copy, all } = QUOTE_DESK_COPY;
const TEXT_ENTRY = "input, textarea, [contenteditable='true']";
const STATUS_OPTIONS = QUOTE_STATUSES.map((value) => ({ value, label: copy.statuses[value] }));
const EQUIPMENT_OPTIONS = [{ value: all, label: copy.allEquipment }, ...EQUIPMENT_TYPES.map((value) => ({ value, label: LOAD_COPY.equipment[value] }))];
const DUE_OPTIONS = [all, ...QUOTE_DUE].map((value) => ({ value, label: copy.dues[value] }));

export default function QuoteQueue({ queue, filters, onFilters, selected, onSelect, onClaim, onRelease }: Props) {
    const announce = useAnnounce();
    const now = useNow();
    const counted = useRef<number | null>(null);
    const items = queue.data ?? [];
    const age = now !== null && queue.dataUpdatedAt > 0 ? (now - queue.dataUpdatedAt) / TIME_MS.minute : 0;

    useEffect(() => {
        if (!queue.data) return;
        if (counted.current !== null && counted.current !== queue.data.length) announce({ message: pluralize(queue.data.length, copy.count) });
        counted.current = queue.data.length;
    }, [queue.data, announce]);

    const step = (offset: number) => {
        const index = items.findIndex((item) => item.id === selected);
        const next = items[Math.min(items.length - 1, Math.max(0, index + offset))];
        if (next) onSelect(next.id);
    };

    const keys: Record<string, () => void> = { [QUOTE_SHORTCUTS.next]: () => step(1), [QUOTE_SHORTCUTS.previous]: () => step(-1), [QUOTE_SHORTCUTS.claim]: onClaim, [QUOTE_SHORTCUTS.release]: onRelease };

    const shortcut = (event: KeyboardEvent<HTMLElement>) => {
        const run = keys[event.key.toLowerCase()];
        if (!run || event.metaKey || event.ctrlKey || event.altKey || (event.target instanceof Element && event.target.closest(TEXT_ENTRY))) return;
        event.preventDefault();
        run();
    };

    const empty = filtered(filters) ? (
        <span className="flex flex-col items-start gap-2">
            {copy.filtered}
            <Button tone="link" size="inline" onPress={() => onFilters(NO_FILTERS)}>
                {copy.clear}
            </Button>
        </span>
    ) : (
        fillTemplate(copy.empty, { time: now === null ? "" : shortTime(new Date(queue.dataUpdatedAt || now).toISOString(), getLocalTimeZone()) })
    );

    return (
        <section aria-label={copy.label} onKeyDown={shortcut} className="border-border-dark bg-background relative flex min-h-0 flex-col border">
            <HudCorners />
            <div className="border-border flex flex-col gap-3 border-b p-3">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="haulr-label text-text">{copy.label}</h2>
                    <Toggletip term={QUOTE_DESK_COPY.shortcuts.term} definition={QUOTE_DESK_COPY.shortcuts.definition} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Select label={copy.status} size="sm" options={STATUS_OPTIONS} value={filters.status[0] ?? "requested"} onChange={(status) => onFilters({ ...filters, status: [status] })} />
                    <Select
                        label={copy.equipment}
                        size="sm"
                        options={EQUIPMENT_OPTIONS}
                        value={filters.equipment[0] ?? all}
                        onChange={(value) => onFilters({ ...filters, equipment: EQUIPMENT_TYPES.filter((type) => type === value) })}
                    />
                </div>
                <SegmentedControl label={copy.due} size="sm" options={DUE_OPTIONS} value={filters.due ?? all} onChange={(due) => onFilters({ ...filters, due: QUOTE_DUE.find((value) => value === due) ?? null })} />
            </div>
            {queue.isFetching ? <ProgressLine className="bg-border" /> : null}
            {age >= QUOTE_DESK.staleMinutes || queue.isError ? (
                <p role="status" className="text-text-secondary border-border flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs">
                    {queue.isError && !queue.data ? copy.failed : fillTemplate(copy.stale, { age: ageOf(age) })}
                    <Button tone="link" size="inline" onPress={() => void queue.refetch()}>
                        {copy.retry}
                    </Button>
                </p>
            ) : null}
            <ListBox
                aria-label={copy.label}
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={selected ? [selected] : []}
                onSelectionChange={(selection) => {
                    const [key] = selection === "all" ? [] : [...selection];
                    if (typeof key === "string") onSelect(key);
                }}
                items={items}
                renderEmptyState={() => <p className="text-text-secondary p-4 text-xs">{queue.isPending ? "" : empty}</p>}
                className="min-h-0 overflow-y-auto outline-none"
            >
                {(item) => <QuoteQueueItem item={item} />}
            </ListBox>
        </section>
    );
}

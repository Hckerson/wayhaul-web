"use client";
import type { UseQueryResult } from "@tanstack/react-query";
import { getLocalTimeZone } from "@internationalized/date";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ListBox } from "react-aria-components";
import ExceptionFilters from "@/components/common/exception-filters";
import ExceptionQueueItem from "@/components/common/exception-queue-item";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import HudCorners from "@/components/ui/hud-corners";
import ProgressLine from "@/components/ui/progress-line";
import Switch from "@/components/ui/switch";
import { TIME_MS } from "@/lib/constants";
import type { ExceptionItemDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { useExceptionShortcuts } from "@/lib/hooks/use-exception-shortcuts";
import { useNow } from "@/lib/hooks/use-now";
import { EXCEPTION_QUEUE, EXCEPTION_SHORTCUTS } from "@/lib/ops/constants";
import { exceptionsFiltered, NO_EXCEPTION_FILTERS } from "@/lib/ops/exceptions";
import { ageOf, shortTime } from "@/lib/tracking/view";
import type { ExceptionFilters as Filters } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    queue: UseQueryResult<ExceptionItemDto[]>;
    filters: Filters;
    onFilters: (filters: Filters) => void;
    selected: string | null;
    onSelect: (exceptionId: string) => void;
    onClaim: () => void;
    onResolve: () => void;
    onClaimNext: () => void;
    claimingNext: boolean;
}

const { queue: copy, shortcuts } = EXCEPTION_COPY;
const TEXT_ENTRY = "input, textarea, select, [contenteditable='true']";

export default function ExceptionQueue({ queue, filters, onFilters, selected, onSelect, onClaim, onResolve, onClaimNext, claimingNext }: Props) {
    const announce = useAnnounce();
    const now = useNow();
    const { enabled, setEnabled } = useExceptionShortcuts();
    const [help, setHelp] = useState(false);
    const counted = useRef<number | null>(null);
    const items = queue.data ?? [];
    const ageSeconds = now !== null && queue.dataUpdatedAt > 0 ? (now - queue.dataUpdatedAt) / TIME_MS.second : 0;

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

    const keys: Record<string, () => void> = {
        [EXCEPTION_SHORTCUTS.next]: () => step(1),
        [EXCEPTION_SHORTCUTS.previous]: () => step(-1),
        [EXCEPTION_SHORTCUTS.claim]: onClaim,
        [EXCEPTION_SHORTCUTS.resolve]: onResolve,
        [EXCEPTION_SHORTCUTS.help]: () => setHelp((shown) => !shown),
    };

    const shortcut = (event: KeyboardEvent<HTMLElement>) => {
        const run = enabled ? keys[event.key.toLowerCase()] : undefined;
        if (!run || event.metaKey || event.ctrlKey || event.altKey || (event.target instanceof Element && event.target.closest(TEXT_ENTRY))) return;
        event.preventDefault();
        run();
    };

    const empty = exceptionsFiltered(filters) ? (
        <span className="flex flex-col items-start gap-2">
            {copy.filtered}
            <Button tone="link" size="inline" onPress={() => onFilters(NO_EXCEPTION_FILTERS)}>
                {copy.clear}
            </Button>
        </span>
    ) : (
        fillTemplate(copy.cleared, { time: now === null ? "" : shortTime(new Date(queue.dataUpdatedAt || now).toISOString(), getLocalTimeZone()) })
    );

    return (
        <section aria-label={copy.label} onKeyDown={shortcut} className="border-border-dark bg-background relative flex min-h-0 flex-col border">
            <HudCorners />
            <div className="border-border flex flex-col gap-3 border-b p-3">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="haulr-label text-text">{queue.data ? pluralize(items.length, copy.count) : copy.label}</h2>
                    <Button tone="accent" size="sm" pending={claimingNext} pendingLabel={copy.claimingNext} onPress={onClaimNext}>
                        {copy.claimNext}
                    </Button>
                </div>
                <ExceptionFilters filters={filters} onChange={onFilters} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Switch label={shortcuts.toggle} size="sm" isSelected={enabled} onChange={setEnabled} />
                    <Button tone="link" size="inline" aria-expanded={help} onPress={() => setHelp((shown) => !shown)}>
                        {shortcuts.label}
                    </Button>
                </div>
                {help ? <p className="text-text-secondary text-xs">{shortcuts.definition}</p> : null}
            </div>
            {queue.isFetching ? <ProgressLine className="bg-border" /> : null}
            {ageSeconds >= EXCEPTION_QUEUE.staleSeconds || queue.isError ? (
                <p role="status" className="text-text-secondary border-border flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs">
                    {queue.isError && !queue.data ? copy.failed : fillTemplate(copy.stale, { age: ageOf(ageSeconds / (TIME_MS.minute / TIME_MS.second)) })}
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
                {(item) => <ExceptionQueueItem item={item} />}
            </ListBox>
        </section>
    );
}

"use client";
import { ListBox } from "react-aria-components";
import ThreadListItem from "@/components/common/thread-list-item";
import Button from "@/components/ui/button";
import HudCorners from "@/components/ui/hud-corners";
import SearchField from "@/components/ui/search-field";
import SegmentedControl from "@/components/ui/segmented-control";
import Switch from "@/components/ui/switch";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import type { useThreads } from "@/lib/hooks/use-messages";
import { useNow } from "@/lib/hooks/use-now";
import { THREAD_KINDS } from "@/lib/messaging/constants";
import { narrowed } from "@/lib/messaging/view";
import type { ThreadFilters } from "@/lib/types";

interface Props {
    threads: ReturnType<typeof useThreads>;
    filters: ThreadFilters;
    search: string;
    onSearch: (value: string) => void;
    onFilters: (next: Partial<ThreadFilters>) => void;
    onClear: () => void;
    selected: string | null;
    onSelect: (threadId: string) => void;
}

const { threads: copy } = MESSAGING_COPY;
const ALL = "all" as const;
const KIND_OPTIONS = [ALL, ...THREAD_KINDS].map((value) => ({ value, label: copy.kinds[value] }));

export default function ThreadList({ threads, filters, search, onSearch, onFilters, onClear, selected, onSelect }: Props) {
    const now = useNow();
    const items = threads.data?.pages.flatMap((page) => page.items) ?? [];

    const empty = narrowed(filters) ? (
        <span className="flex flex-col items-start gap-2">
            {copy.filtered}
            <Button tone="link" size="inline" onPress={onClear}>
                {copy.clear}
            </Button>
        </span>
    ) : (
        copy.empty
    );

    return (
        <section aria-label={copy.label} className="border-border-dark bg-background relative flex min-h-0 flex-col border">
            <HudCorners />
            <div className="border-border flex flex-col gap-3 border-b p-3">
                <h2 className="haulr-label text-text">{copy.label}</h2>
                <SearchField label={copy.search} value={search} onChange={onSearch} placeholder={copy.searchPlaceholder} size="sm" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <SegmentedControl label={copy.kind} size="sm" options={KIND_OPTIONS} value={filters.kind ?? ALL} onChange={(kind) => onFilters({ kind: THREAD_KINDS.find((value) => value === kind) ?? null })} />
                    <Switch label={copy.unread} isSelected={filters.unread} onChange={(unread) => onFilters({ unread })} />
                </div>
            </div>
            {threads.isError && items.length === 0 ? (
                <p role="status" className="text-text-secondary flex flex-wrap items-center gap-2 p-4 text-xs">
                    {copy.failed}
                    <Button tone="link" size="inline" onPress={() => void threads.refetch()}>
                        {copy.retry}
                    </Button>
                </p>
            ) : (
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
                    renderEmptyState={() => <p className="text-text-secondary p-4 text-xs">{threads.isPending ? "" : empty}</p>}
                    className="min-h-0 flex-1 overflow-y-auto outline-none"
                >
                    {(thread) => <ThreadListItem thread={thread} now={now} />}
                </ListBox>
            )}
            {threads.hasNextPage ? (
                <Button tone="ghost" size="sm" className="border-border border-t" pending={threads.isFetchingNextPage} onPress={() => void threads.fetchNextPage()}>
                    {copy.more}
                </Button>
            ) : null}
        </section>
    );
}

"use client";
import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "@carbon/icons-react";
import Conversation from "@/components/common/conversation";
import ThreadList from "@/components/common/thread-list";
import Button from "@/components/ui/button";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { useDebouncedSearch } from "@/lib/hooks/use-debounced-search";
import { useThreads } from "@/lib/hooks/use-messages";
import { useWide } from "@/lib/hooks/use-wide";
import { QUICK_FIND } from "@/lib/loads/constants";
import { NO_THREAD_FILTERS, threadParams, threadSearch } from "@/lib/messaging/view";
import type { ThreadFilters } from "@/lib/types";

interface Props {
    initial: { filters: ThreadFilters; thread: string | null };
}

const { threads: copy } = MESSAGING_COPY;
const PANE = "h-[min(48rem,calc(100svh-12rem))]";

export default function MessagesBoard({ initial }: Props) {
    const pathname = usePathname();
    const wide = useWide();
    const [filters, setFilters] = useState(initial.filters);
    const [selected, setSelected] = useState(initial.thread);
    const { search, setSearch, debouncedSearch } = useDebouncedSearch(initial.filters.q, QUICK_FIND.debounceMs);
    const applied: ThreadFilters = { ...filters, q: debouncedSearch.trim().toUpperCase() };
    const threads = useThreads(threadParams(applied));

    const href = `${pathname}${threadSearch(applied, selected)}`;

    useEffect(() => {
        window.history.replaceState(null, "", href);
    }, [href]);

    const change = (next: Partial<ThreadFilters>) => setFilters((current) => ({ ...current, ...next }));
    const clear = () => {
        setFilters(NO_THREAD_FILTERS);
        setSearch("");
    };
    const listing = wide || selected === null;

    return (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)]">
            <div className={clsx(PANE, listing ? "flex flex-col" : "hidden")}>
                <ThreadList threads={threads} filters={filters} search={search} onSearch={setSearch} onFilters={change} onClear={clear} selected={selected} onSelect={setSelected} />
            </div>
            <div className={clsx(PANE, "min-w-0 flex-col", selected === null && !wide ? "hidden" : "flex")}>
                {selected === null ? (
                    <p className="text-text-secondary text-sm">{copy.choose}</p>
                ) : (
                    <>
                        {wide ? null : (
                            <Button tone="link" size="sm" icon={ArrowLeft} className="self-start" onPress={() => setSelected(null)}>
                                {copy.back}
                            </Button>
                        )}
                        <Conversation key={selected} threadId={selected} className="flex-1" />
                    </>
                )}
            </div>
        </div>
    );
}

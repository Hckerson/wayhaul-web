"use client";
import { getLocalTimeZone } from "@internationalized/date";
import { ListBox } from "react-aria-components";
import LiveSection from "@/components/common/live-section";
import TicketQueueItem from "@/components/common/ticket-queue-item";
import Button from "@/components/ui/button";
import HudCorners from "@/components/ui/hud-corners";
import Select from "@/components/ui/select";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { TICKET_STATUSES } from "@/lib/enums/ticket-status";
import { TICKET_URGENCIES } from "@/lib/enums/ticket-urgency";
import { useTicketQueue } from "@/lib/hooks/use-tickets";
import { shortTime } from "@/lib/tracking/view";
import type { TicketQueueFilters, TicketStatus, TicketUrgency } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    filters: TicketQueueFilters;
    onFilters: (filters: TicketQueueFilters) => void;
    selected: string | null;
    onSelect: (reference: string) => void;
    onTakeNext: () => void;
    taking: boolean;
}

const { queue: copy, statuses, urgencies } = SUPPORT_CONSOLE_COPY;
const ANY = "any";
const STATUS_OPTIONS = [{ value: ANY, label: copy.active }, ...TICKET_STATUSES.map((value) => ({ value, label: statuses[value] }))];
const URGENCY_OPTIONS = [{ value: ANY, label: copy.any }, ...TICKET_URGENCIES.map((value) => ({ value, label: urgencies[value] }))];
const isStatus = (value: string): value is TicketStatus => TICKET_STATUSES.some((status) => status === value);
const isUrgency = (value: string): value is TicketUrgency => TICKET_URGENCIES.some((urgency) => urgency === value);

export default function TicketQueue({ filters, onFilters, selected, onSelect, onTakeNext, taking }: Props) {
    const queue = useTicketQueue(filters);
    const filtered = filters.status !== null || filters.urgency !== null;

    return (
        <section aria-label={copy.label} className="border-border-dark bg-background relative flex min-h-0 flex-col border">
            <HudCorners />
            <div className="border-border flex flex-col gap-3 border-b p-3">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="haulr-label text-text">{queue.data ? pluralize(queue.data.pages[0]?.total ?? 0, copy.count) : copy.label}</h2>
                    <Button tone="accent" size="sm" pending={taking} pendingLabel={copy.taking} onPress={onTakeNext}>
                        {copy.takeNext}
                    </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Select label={copy.status} size="sm" options={STATUS_OPTIONS} value={filters.status ?? ANY} onChange={(value) => onFilters({ ...filters, status: isStatus(value) ? value : null })} />
                    <Select label={copy.urgency} size="sm" options={URGENCY_OPTIONS} value={filters.urgency ?? ANY} onChange={(value) => onFilters({ ...filters, urgency: isUrgency(value) ? value : null })} />
                </div>
            </div>
            <div className="min-h-0 overflow-y-auto">
                <LiveSection label={copy.label} query={queue}>
                    {(data) => {
                        const items = data.pages.flatMap((page) => page.items);
                        const checked = data.pages[0]?.checkedAt;
                        return (
                            <div className="flex flex-col">
                                <ListBox
                                    aria-label={copy.label}
                                    selectionMode="single"
                                    selectedKeys={selected ? [selected] : []}
                                    onSelectionChange={(selection) => {
                                        const [key] = selection === "all" ? [] : [...selection];
                                        if (typeof key === "string") onSelect(key);
                                    }}
                                    items={items}
                                    renderEmptyState={() => (
                                        <div className="text-text-secondary flex flex-col items-start gap-2 p-4 text-xs">
                                            {filtered ? copy.filtered : fillTemplate(copy.clear, { time: checked ? shortTime(checked, getLocalTimeZone()) : "" })}
                                            {filtered ? (
                                                <Button tone="link" size="inline" onPress={() => onFilters({ status: null, urgency: null })}>
                                                    {copy.clearFilters}
                                                </Button>
                                            ) : null}
                                        </div>
                                    )}
                                    className="outline-none"
                                >
                                    {(item) => <TicketQueueItem item={item} />}
                                </ListBox>
                                {queue.hasNextPage ? (
                                    <Button tone="ghost" size="sm" className="m-3 self-start" pending={queue.isFetchingNextPage} onPress={() => void queue.fetchNextPage()}>
                                        {copy.more}
                                    </Button>
                                ) : null}
                            </div>
                        );
                    }}
                </LiveSection>
            </div>
        </section>
    );
}

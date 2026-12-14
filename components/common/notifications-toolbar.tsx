"use client";
import Button from "@/components/ui/button";
import SegmentedControl from "@/components/ui/segmented-control";
import Select from "@/components/ui/select";
import { NOTIFICATIONS_PAGE_COPY as copy } from "@/lib/data/notifications-page";
import { NOTIFICATION_GROUP_KEYS } from "@/lib/notifications/constants";
import type { NotificationFilters } from "@/lib/types";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    filters: NotificationFilters;
    onFilters: (filters: NotificationFilters) => void;
    unread: number | null;
    selected: number;
    pending: boolean;
    onMarkAll: () => void;
    onMarkSelected: () => void;
}

const ALL = "all";
const GROUP_OPTIONS = [{ value: ALL, label: copy.allTypes }, ...NOTIFICATION_GROUP_KEYS.map((value) => ({ value, label: copy.groups[value] }))];

export default function NotificationsToolbar({ filters, onFilters, unread, selected, pending, onMarkAll, onMarkSelected }: Props) {
    const nothing = unread === 0 ? copy.nothingUnread : undefined;

    return (
        <div className="border-border flex flex-wrap items-end justify-between gap-3 border-b pb-3">
            <div className="flex flex-wrap items-end gap-3">
                <SegmentedControl
                    label={copy.show}
                    size="sm"
                    options={copy.views}
                    value={filters.unread ? "unread" : "all"}
                    onChange={(view) => onFilters({ ...filters, unread: view === "unread" })}
                />
                <Select
                    label={copy.type}
                    size="sm"
                    options={GROUP_OPTIONS}
                    value={filters.group ?? ALL}
                    onChange={(value) => onFilters({ ...filters, group: NOTIFICATION_GROUP_KEYS.find((key) => key === value) ?? null })}
                />
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {selected > 0 ? (
                    <Button tone="outline" size="sm" pending={pending} pendingLabel={copy.marking} onPress={onMarkSelected}>
                        {pluralize(selected, copy.markSelected)}
                    </Button>
                ) : null}
                <Button tone="ink" size="sm" pending={pending && selected === 0} pendingLabel={copy.marking} disabledReason={nothing} onPress={onMarkAll}>
                    {pluralize(unread ?? 0, copy.markAll)}
                </Button>
            </div>
        </div>
    );
}

"use client";
import { getLocalTimeZone } from "@internationalized/date";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import NotificationItem from "@/components/common/notification-item";
import NotificationsToolbar from "@/components/common/notifications-toolbar";
import SectionFailure from "@/components/common/section-failure";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import { NOTIFICATIONS_PAGE_COPY as copy } from "@/lib/data/notifications-page";
import { useMarkAllRead, useMarkSelectedRead, useNotifications, useUnreadCount } from "@/lib/hooks/use-notifications";
import { useNow } from "@/lib/hooks/use-now";
import { useOnline } from "@/lib/hooks/use-online";
import { byDay, feedQuery, feedSearch, NO_NOTIFICATION_FILTERS } from "@/lib/notifications/feed";
import { shortTime } from "@/lib/tracking/view";
import type { NotificationFilters } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    initial: NotificationFilters;
}

export default function NotificationsFeed({ initial }: Props) {
    const pathname = usePathname();
    const announce = useAnnounce();
    const online = useOnline();
    const now = useNow();
    const [filters, setFilters] = useState(initial);
    const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
    const feed = useNotifications(feedQuery(filters));
    const unread = useUnreadCount().data?.count ?? null;
    const markAll = useMarkAllRead();
    const markSelected = useMarkSelectedRead();
    const items = feed.data?.pages.flatMap((page) => page.items) ?? [];
    const filtered = filters.unread || filters.group !== null;
    const checked = new Date(feed.dataUpdatedAt || now || 0).toISOString();

    useEffect(() => {
        window.history.replaceState(null, "", `${pathname}${feedSearch(filters)}`);
    }, [pathname, filters]);

    const done = (count: number) => (left: { count: number }) =>
        announce({ message: fillTemplate(pluralize(count, copy.marked), { unread: left.count ? pluralize(left.count, copy.unreadCount) : copy.allRead }) });
    const failed = () => announce({ message: online ? copy.markFailed : copy.offline });

    const markAllRead = () => markAll.mutate(items[0]?.id, { onSuccess: done(unread ?? 0), onError: failed });
    const markChosen = () => {
        const ids = [...selected];
        markSelected.mutate(ids, { onSuccess: done(ids.length), onError: failed });
        setSelected(new Set());
    };
    const toggle = (id: string) => (on: boolean) =>
        setSelected((current) => {
            const next = new Set(current);
            if (on) next.add(id);
            else next.delete(id);
            return next;
        });

    return (
        <div className="flex flex-col gap-4">
            <NotificationsToolbar
                filters={filters}
                onFilters={(next) => {
                    setFilters(next);
                    setSelected(new Set());
                }}
                unread={unread}
                selected={selected.size}
                pending={markAll.isPending || markSelected.isPending}
                onMarkAll={markAllRead}
                onMarkSelected={markChosen}
            />
            {feed.isError ? <SectionFailure label={feed.data ? copy.stale : copy.failed} failure={failureFrom(feed.error)} onRetry={() => void feed.refetch()} /> : null}
            {feed.isPending ? <Skeleton lines={6} /> : null}
            {feed.isSuccess && items.length === 0 ? (
                filtered ? (
                    <p className="text-text-secondary flex flex-wrap items-center gap-2 text-sm">
                        {filters.unread && filters.group === null ? fillTemplate(copy.caughtUp, { time: shortTime(checked, getLocalTimeZone()) }) : copy.filtered}
                        <Button tone="link" size="inline" onPress={() => setFilters(NO_NOTIFICATION_FILTERS)}>
                            {copy.clear}
                        </Button>
                    </p>
                ) : (
                    <div className="flex max-w-xl flex-col items-start gap-2">
                        <h2 className="text-text text-h6">{copy.empty.title}</h2>
                        <p className="text-text-secondary text-sm">{copy.empty.body}</p>
                        <ButtonLink href={appRoutes.settings()} tone="outline" size="sm">
                            {copy.empty.action}
                        </ButtonLink>
                    </div>
                )
            ) : null}
            {!filtered && unread === 0 && items.length > 0 ? <p className="text-text-secondary text-sm">{fillTemplate(copy.caughtUp, { time: shortTime(checked, getLocalTimeZone()) })}</p> : null}
            {now !== null
                ? byDay(items, now, getLocalTimeZone()).map((day) => (
                      <section key={day.key} aria-label={day.label} className="flex flex-col gap-1">
                          <h2 className="haulr-label text-text-muted">{day.label}</h2>
                          <ul className="border-border-dark border">
                              {day.items.map((notification) => (
                                  <NotificationItem key={notification.id} notification={notification} now={now} selection={{ selected: selected.has(notification.id), onToggle: toggle(notification.id) }} />
                              ))}
                          </ul>
                      </section>
                  ))
                : null}
            {feed.hasNextPage ? (
                <Button tone="outline" size="sm" pending={feed.isFetchingNextPage} pendingLabel={copy.loadingMore} onPress={() => void feed.fetchNextPage()} className="self-start">
                    {copy.loadMore}
                </Button>
            ) : null}
        </div>
    );
}

import { TIME_MS } from "@/lib/constants";
import type { NotificationDto } from "@/lib/contract/schemas";
import { NOTIFICATIONS_PAGE_COPY as copy } from "@/lib/data/notifications-page";
import { NOTIFICATION_GROUP_KEYS, NOTIFICATION_GROUPS, NOTIFICATION_PARAMS } from "@/lib/notifications/constants";
import { dayName } from "@/lib/tracking/view";
import type { NotificationFilters, NotificationGroup, PageParams } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";

type Search = Record<string, string | string[] | undefined>;

export const NO_NOTIFICATION_FILTERS: NotificationFilters = { unread: false, group: null };

const groupOf = (value: string): NotificationGroup | null => NOTIFICATION_GROUP_KEYS.find((key) => key === value) ?? null;

export const parseNotificationSearch = (search: Search): NotificationFilters => {
    const group = search[NOTIFICATION_PARAMS.event];
    return { unread: search[NOTIFICATION_PARAMS.unread] === "true", group: typeof group === "string" ? groupOf(group) : null };
};

export const feedQuery = ({ unread, group }: NotificationFilters): Omit<PageParams, "cursor"> => ({
    unread: unread ? "true" : undefined,
    event: group ? NOTIFICATION_GROUPS[group].join(",") : undefined,
});

export const feedSearch = ({ unread, group }: NotificationFilters) => queryString({ [NOTIFICATION_PARAMS.unread]: unread ? "true" : undefined, [NOTIFICATION_PARAMS.event]: group ?? undefined });

const ISO_DAY_LOCALE = "en-CA";

const dayKey = (iso: string, timeZone: string) => new Intl.DateTimeFormat(ISO_DAY_LOCALE, { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export const byDay = (items: readonly NotificationDto[], now: number, timeZone: string) => {
    const today = dayKey(new Date(now).toISOString(), timeZone);
    const yesterday = dayKey(new Date(now - TIME_MS.day).toISOString(), timeZone);
    const days = new Map<string, { label: string; items: NotificationDto[] }>();
    items.forEach((item) => {
        const key = dayKey(item.createdAt, timeZone);
        const label = key === today ? copy.today : key === yesterday ? copy.yesterday : dayName(item.createdAt, timeZone);
        const day = days.get(key) ?? { label, items: [] };
        day.items.push(item);
        days.set(key, day);
    });
    return [...days.entries()].map(([key, day]) => ({ key, ...day }));
};

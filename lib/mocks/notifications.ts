import { HTTP_STATUS } from "@/lib/constants";
import { notificationDtoSchema } from "@/lib/contract/schemas";
import { NOTIFICATION_FEED } from "@/lib/notifications/constants";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { settleExports } from "@/lib/mocks/load-exports";
import { syncNotifications } from "@/lib/mocks/notification-sync";
import { inAppOn } from "@/lib/mocks/settings-store";
import { queryOf } from "@/lib/validations/freight";
import { markAllReadSchema, markSelectedReadSchema, notificationQuerySchema } from "@/lib/validations/notifications";

const mine = ({ user }: MockCaller) => {
    settleExports();
    syncNotifications(new Date().getTime());
    return [...freightStore().notifications.values()]
        .filter((notification) => notification.userId === user.id && inAppOn(user, notification.event))
        .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt) || second.id.localeCompare(first.id));
};

const unread = (caller: MockCaller) => ({ count: mine(caller).filter((notification) => !notification.readAt).length });

export const listNotifications = withCaller(({ path }, _params, caller) => {
    const query = notificationQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);

    const { cursor, limit = NOTIFICATION_FEED.pageSize, unread: unreadOnly, event } = query.data;
    const all = mine(caller).filter((notification) => (!unreadOnly || !notification.readAt) && (!event?.length || event.includes(notification.event)));
    const start = cursor ? all.findIndex((notification) => notification.id === cursor) + 1 : 0;
    const items = all.slice(start, start + limit).map((notification) => notificationDtoSchema.parse(notification));
    return ok(HTTP_STATUS.ok, { items, nextCursor: start + limit < all.length ? (items.at(-1)?.id ?? null) : null });
});

export const unreadCount = withCaller((_request, _params, caller) => ok(HTTP_STATUS.ok, unread(caller)));

export const markRead = withCaller((_request, { notificationId }, caller) => {
    const notification = mine(caller).find((candidate) => candidate.id === notificationId);
    if (notification && !notification.readAt) notification.readAt = new Date().toISOString();
    return ok(HTTP_STATUS.ok, unread(caller));
});

export const markAllRead = withCaller(({ path, body }, _params, caller) => {
    const input = markAllReadSchema.safeParse(body ?? {});
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const readAt = new Date().toISOString();
    const all = mine(caller);
    const seen = input.data.upTo ? all.find((notification) => notification.id === input.data.upTo) : undefined;
    const cutoff = seen ? Date.parse(seen.createdAt) : Number.POSITIVE_INFINITY;
    for (const notification of all) if (Date.parse(notification.createdAt) <= cutoff) notification.readAt ??= readAt;
    return ok(HTTP_STATUS.ok, unread(caller));
});

export const markSelectedRead = withCaller(({ path, body }, _params, caller) => {
    const input = markSelectedReadSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const readAt = new Date().toISOString();
    for (const notification of mine(caller)) if (input.data.ids.includes(notification.id)) notification.readAt ??= readAt;
    return ok(HTTP_STATUS.ok, unread(caller));
});

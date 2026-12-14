import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { markAllNotificationsRead } from "@/lib/actions/mark-all-notifications-read";
import { markNotificationRead } from "@/lib/actions/mark-notification-read";
import { markNotificationsRead } from "@/lib/actions/mark-notifications-read";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { NotificationPageDto, UnreadCountDto } from "@/lib/contract/schemas";
import { REFRESH_MS } from "@/lib/loads/constants";
import type { PageParams } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { notificationPageEnvelopeSchema, unreadCountEnvelopeSchema } from "@/lib/validations/freight";

const FIRST_PAGE = "";

type Feed = InfiniteData<NotificationPageDto, string>;
type Mark = { ids: readonly string[] | null; upTo?: string };

export const notificationKeys = {
    all: ["notifications"] as const,
    list: (query?: Omit<PageParams, "cursor">) => (query ? (["notifications", "list", query] as const) : (["notifications", "list"] as const)),
    unread: () => ["notifications", "unread"] as const,
};

export const useUnreadCount = () =>
    useQuery({
        queryKey: notificationKeys.unread(),
        queryFn: async ({ signal }) => unreadCountEnvelopeSchema.parse(await local.get(apiRoutes.unreadCount(), { signal })).data,
        staleTime: REFRESH_MS.notifications,
        refetchInterval: REFRESH_MS.notifications,
        ...READ_RETRY,
    });

export const useNotifications = (query: Omit<PageParams, "cursor"> = {}, enabled = true) =>
    useInfiniteQuery({
        queryKey: notificationKeys.list(query),
        queryFn: async ({ pageParam, signal }) =>
            notificationPageEnvelopeSchema.parse(await local.get(apiRoutes.notifications({ ...query, cursor: pageParam || undefined }), { signal })).data,
        initialPageParam: FIRST_PAGE,
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        placeholderData: keepPreviousData,
        enabled,
        ...READ_RETRY,
    });

const markFeed = (feed: Feed | undefined, { ids }: Mark, readAt: string): Feed | undefined =>
    feed && {
        ...feed,
        pages: feed.pages.map((page) => ({ ...page, items: page.items.map((item) => (item.readAt === null && (ids === null || ids.includes(item.id)) ? { ...item, readAt } : item)) })),
    };

const useReadMutation = <I>(run: (input: I) => Promise<UnreadCountDto>, mark: (input: I) => Mark, optimistic: (count: number, input: I) => number) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: run,
        onMutate: async (input: I) => {
            await client.cancelQueries({ queryKey: notificationKeys.all });
            const previous = client.getQueryData<UnreadCountDto>(notificationKeys.unread());
            const feeds = client.getQueriesData<Feed>({ queryKey: notificationKeys.list() });
            if (previous) client.setQueryData(notificationKeys.unread(), { count: optimistic(previous.count, input) });
            const readAt = new Date().toISOString();
            feeds.forEach(([key, feed]) => client.setQueryData(key, markFeed(feed, mark(input), readAt)));
            return { previous, feeds };
        },
        onError: (_error, _input, context) => {
            client.setQueryData(notificationKeys.unread(), context?.previous);
            context?.feeds.forEach(([key, feed]) => client.setQueryData(key, feed));
        },
        onSuccess: (unread) => client.setQueryData(notificationKeys.unread(), unread),
        onSettled: () => client.invalidateQueries({ queryKey: notificationKeys.list() }),
    });
};

export const useMarkRead = () =>
    useReadMutation(
        async (notificationId: string) => unwrap(await markNotificationRead(notificationId)),
        (notificationId) => ({ ids: [notificationId] }),
        (count) => Math.max(0, count - 1),
    );

export const useMarkSelectedRead = () =>
    useReadMutation(
        async (ids: readonly string[]) => unwrap(await markNotificationsRead({ ids: [...ids] })),
        (ids) => ({ ids }),
        (count, ids) => Math.max(0, count - ids.length),
    );

export const useMarkAllRead = () =>
    useReadMutation(
        async (upTo: string | undefined) => unwrap(await markAllNotificationsRead(upTo ? { upTo } : {})),
        () => ({ ids: null }),
        () => 0,
    );

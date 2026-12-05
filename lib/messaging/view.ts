import { appRoutes } from "@/lib/app-routes";
import { TIME_MS } from "@/lib/constants";
import type { MessageDto, ThreadDto } from "@/lib/contract/schemas";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { THREAD_KINDS, THREAD_PARAM } from "@/lib/messaging/constants";
import type { OutboxItem, ThreadFilters, ThreadListParams } from "@/lib/types";
import { UI_LOCALE } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

type Search = Record<string, string | string[] | undefined>;

const parties = new Intl.ListFormat(UI_LOCALE, { style: "long", type: "conjunction" });
const clock = new Intl.DateTimeFormat(UI_LOCALE, { hour: "numeric", minute: "2-digit" });
const dated = new Intl.DateTimeFormat(UI_LOCALE, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export const NO_THREAD_FILTERS: ThreadFilters = { unread: false, kind: null, q: "" };

export const listNames = (names: readonly string[]) => parties.format(names);

export const visibleTo = ({ participants }: Pick<ThreadDto, "participants">) => fillTemplate(MESSAGING_COPY.conversation.visibleTo, { parties: parties.format(participants) });

export const messageTime = (iso: string, now: number | null) => {
    const moment = Date.parse(iso);
    return now !== null && now - moment < TIME_MS.day && new Date(now).getDate() === new Date(moment).getDate() ? clock.format(moment) : dated.format(moment);
};

export const threadHref = (threadId: string) => `${appRoutes.messages()}${queryString({ [THREAD_PARAM]: threadId })}`;

export const parseThreadSearch = (search: Search) => {
    const thread = search[THREAD_PARAM];
    const kind = THREAD_KINDS.find((candidate) => candidate === search.kind) ?? null;
    const q = typeof search.q === "string" ? search.q.trim().toUpperCase() : "";
    return { filters: { unread: search.unread === "true", kind, q }, thread: typeof thread === "string" && thread ? thread : null };
};

export const threadParams = ({ unread, kind, q }: ThreadFilters): ThreadListParams => ({ unread: unread || undefined, kind: kind ?? undefined, q: q || undefined });

export const threadSearch = (filters: ThreadFilters, thread: string | null) => queryString({ ...threadParams(filters), [THREAD_PARAM]: thread ?? undefined });

export const narrowed = ({ unread, kind, q }: ThreadFilters) => unread || kind !== null || q !== "";

export const pendingOnly = (messages: readonly MessageDto[], outbox: readonly OutboxItem[]) => outbox.filter((item) => !messages.some((message) => message.clientId === item.clientId));

export const latestFromOthers = (messages: readonly MessageDto[]) => [...messages].reverse().find((message) => !message.mine) ?? null;

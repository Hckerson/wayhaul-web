import { TIME_MS } from "@/lib/constants";

export const MESSAGE_MAX_LENGTH = 4_000;

export const MESSAGING = {
    attachmentsMax: 10,
    pageSize: 50,
    maxPage: 200,
    threadPollMs: 10 * TIME_MS.second,
    indexPollMs: 60 * TIME_MS.second,
    previewMax: 120,
    draftKey: "haulr.message-drafts",
    scanPollMs: 2 * TIME_MS.second,
} as const;

export const THREAD_KINDS = ["load", "ticket"] as const;

export const THREAD_PARAM = "thread";

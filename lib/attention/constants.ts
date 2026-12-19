import { TIME_MS } from "@/lib/constants";
import type { AttentionScope } from "@/lib/types";

export const ATTENTION_SCOPES = ["shipper", "carrier", "ops", "finance"] as const satisfies readonly AttentionScope[];

export const ATTENTION = {
    refreshMs: TIME_MS.minute,
    pageSize: 50,
    maxPage: 200,
    countdownMinutes: 60,
    staleMinutes: 5,
} as const;

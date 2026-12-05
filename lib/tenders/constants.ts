import { TIME_MS } from "@/lib/constants";
import type { TenderFallback, TenderStrategy } from "@/lib/types";

export const TENDER = {
    window: { default: 15, min: 5, max: 120 },
    refreshMs: 20 * TIME_MS.second,
    warnMinutes: [5, 1],
    searchMin: 2,
    reasonMax: 280,
} as const;

export const TENDER_STRATEGIES = ["both", "waterfall", "openMarket"] as const satisfies readonly TenderStrategy[];

export const TENDER_FALLBACKS = ["openMarket", "none"] as const satisfies readonly TenderFallback[];

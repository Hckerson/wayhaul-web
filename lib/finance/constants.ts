import { TIME_MS } from "@/lib/constants";
import { decidePodDtoSchema, podReviewItemDtoSchema } from "@/lib/contract/schemas";
import { METRIC_PERIODS } from "@/lib/dashboard/constants";
import type { RoleKey } from "@/lib/types";

export const FINANCE = {
    refreshMs: TIME_MS.minute,
    pageSize: 50,
    pageMax: 200,
    noteMax: 500,
    shortcutStorage: "haulr:pod-shortcuts",
} as const;

export const FINANCE_ROLES = ["internal.finance"] as const satisfies readonly RoleKey[];

export const POD_CHECKS = podReviewItemDtoSchema.shape.checks.element.options;

export const POD_REJECT_REASONS = decidePodDtoSchema.shape.reason.unwrap().unwrap().options;

export const POD_SHORTCUTS = { verify: "v", reject: "x", next: "j", previous: "k" } as const;

export const RECEIVABLE_PERIODS = ["now"] as const;

export const QUICK_PAY_PERIODS = METRIC_PERIODS;

export const AGING_BUCKETS = [
    { id: "agingCurrent", from: null, to: 0 },
    { id: "aging1to30", from: 1, to: 30 },
    { id: "aging31to60", from: 31, to: 60 },
    { id: "aging61to90", from: 61, to: 90 },
    { id: "aging90plus", from: 91, to: null },
] as const;

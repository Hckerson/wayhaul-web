import type { ACTIVE_GROUPS, METRIC_PERIODS } from "@/lib/dashboard/constants";

export type MetricPeriod = (typeof METRIC_PERIODS)[number];

export type ActiveGroupId = (typeof ACTIVE_GROUPS)[number]["id"];

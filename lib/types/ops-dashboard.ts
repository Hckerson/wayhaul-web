import type { CoverageRiskItemDto, MetricSetDto } from "@/lib/contract/schemas";
import type { AGENT_METRIC_PERIODS } from "@/lib/ops/constants";

export type AgentMetricPeriod = (typeof AGENT_METRIC_PERIODS)[number];

export type AnyMetricPeriod = MetricSetDto["period"];

export type MetricScope = MetricSetDto["scope"];

export type RiskBand = CoverageRiskItemDto["band"];

export interface CoverageRiskQuery {
    cursor?: string;
    limit?: number;
}

export interface MockAgentActivity {
    claimedMinutesAgo: number;
    resolvedMinutesAgo: number | null;
}

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { DASHBOARD } from "@/lib/dashboard/constants";
import { OPS_DASHBOARD } from "@/lib/ops/constants";
import type { AnyMetricPeriod, MetricScope } from "@/lib/types";
import { READ_RETRY } from "@/lib/utils/action-result";
import { metricSetEnvelopeSchema } from "@/lib/validations/dashboard";

export const metricKeys = {
    all: ["metrics"] as const,
    set: (scope: MetricScope, period: AnyMetricPeriod) => ["metrics", scope, period] as const,
};

export const useMetrics = (scope: MetricScope, period: AnyMetricPeriod) => {
    const refreshMs = scope === "agent" ? OPS_DASHBOARD.refreshMs : DASHBOARD.refreshMs;
    return useQuery({
        queryKey: metricKeys.set(scope, period),
        queryFn: async ({ signal }) => metricSetEnvelopeSchema.parse(await local.get(apiRoutes.metrics(scope, period), { signal })).data,
        placeholderData: keepPreviousData,
        staleTime: refreshMs,
        refetchInterval: refreshMs,
        ...READ_RETRY,
    });
};

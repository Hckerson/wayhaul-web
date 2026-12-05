import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { DASHBOARD } from "@/lib/dashboard/constants";
import type { MetricPeriod } from "@/lib/types";
import { READ_RETRY } from "@/lib/utils/action-result";
import { metricSetEnvelopeSchema } from "@/lib/validations/dashboard";

export const metricKeys = {
    set: (period: MetricPeriod) => ["metrics", "shipper", period] as const,
};

export const useMetrics = (period: MetricPeriod) =>
    useQuery({
        queryKey: metricKeys.set(period),
        queryFn: async ({ signal }) => metricSetEnvelopeSchema.parse(await local.get(apiRoutes.metrics(period), { signal })).data,
        placeholderData: keepPreviousData,
        staleTime: DASHBOARD.refreshMs,
        refetchInterval: DASHBOARD.refreshMs,
        ...READ_RETRY,
    });

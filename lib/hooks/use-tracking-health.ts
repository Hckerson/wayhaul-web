import { useQuery } from "@tanstack/react-query";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { positionKeys } from "@/lib/hooks/use-load-positions";
import { OPS_DASHBOARD } from "@/lib/ops/constants";
import { READ_RETRY } from "@/lib/utils/action-result";
import { trackingHealthEnvelopeSchema } from "@/lib/validations/ops-dashboard";

export const useTrackingHealth = () =>
    useQuery({
        queryKey: positionKeys.health(),
        queryFn: async ({ signal }) => trackingHealthEnvelopeSchema.parse(await local.get(apiRoutes.trackingHealth(), { signal })).data,
        refetchInterval: OPS_DASHBOARD.refreshMs,
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: true,
        staleTime: OPS_DASHBOARD.refreshMs,
        ...READ_RETRY,
    });

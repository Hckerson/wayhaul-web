import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { endViewAs } from "@/lib/actions/end-view-as";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { appRoutes } from "@/lib/app-routes";
import type { EndViewAsDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE, VIEW_AS } from "@/lib/support/constants";
import { queryString } from "@/lib/utils/query-string";
import { viewAsStateEnvelopeSchema } from "@/lib/validations/support-console";

export const viewAsKeys = { session: () => ["view-as", "session"] as const };

export const consoleHref = (ticket: string, ended?: EndViewAsDto["cause"]) =>
    `${appRoutes.supportConsole()}${queryString({ [SUPPORT_CONSOLE.ticketParam]: ticket, [VIEW_AS.endedParam]: ended })}`;

export const useViewAsState = (active: boolean) =>
    useQuery({
        queryKey: viewAsKeys.session(),
        queryFn: async ({ signal }) => viewAsStateEnvelopeSchema.parse(await local.get(apiRoutes.viewAsSession(), { signal })).data,
        enabled: active,
        refetchInterval: VIEW_AS.stateRefreshMs,
        refetchIntervalInBackground: true,
        retry: false,
    });

export const useEndViewAs = (ticket: string) => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (cause: EndViewAsDto["cause"]) => endViewAs(cause),
        onSettled: (_result, _error, cause) => {
            client.clear();
            window.location.assign(consoleHref(ticket, cause));
        },
    });
};

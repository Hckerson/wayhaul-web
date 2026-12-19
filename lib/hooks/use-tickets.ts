import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { startViewAs } from "@/lib/actions/start-view-as";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { StartViewAsDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE } from "@/lib/support/constants";
import type { TicketQueueFilters, TicketStatus } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { requesterContextEnvelopeSchema, ticketEnvelopeSchema, ticketQueueEnvelopeSchema } from "@/lib/validations/support-console";
import { ticketListSchema } from "@/lib/validations/support";

export const ticketKeys = {
    all: ["tickets"] as const,
    mine: (status?: TicketStatus) => ["tickets", "mine", status ?? "all"] as const,
    queues: () => ["tickets", "queue"] as const,
    queue: (filters: TicketQueueFilters) => ["tickets", "queue", filters] as const,
    ticket: (reference: string) => ["tickets", "ticket", reference] as const,
    requesterContext: (reference: string) => ["tickets", "requester", reference] as const,
};

export const useTickets = (status: TicketStatus | undefined, enabled: boolean) =>
    useQuery({
        queryKey: ticketKeys.mine(status),
        queryFn: async ({ signal }) => ticketListSchema.parse(await local.get(apiRoutes.tickets(status), { signal })).data,
        enabled,
        refetchOnWindowFocus: true,
    });

export const useTicketQueue = (filters: TicketQueueFilters) =>
    useInfiniteQuery({
        queryKey: ticketKeys.queue(filters),
        queryFn: async ({ signal, pageParam }) =>
            ticketQueueEnvelopeSchema.parse(
                await local.get(apiRoutes.supportQueue({ status: filters.status ?? undefined, urgency: filters.urgency ?? undefined, cursor: pageParam || undefined, limit: SUPPORT_CONSOLE.pageSize }), { signal }),
            ).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        placeholderData: keepPreviousData,
        refetchInterval: SUPPORT_CONSOLE.queueRefreshMs,
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: true,
        ...READ_RETRY,
    });

export const useTicket = (reference: string | null) =>
    useQuery({
        queryKey: ticketKeys.ticket(reference ?? ""),
        queryFn: async ({ signal }) => ticketEnvelopeSchema.parse(await local.get(apiRoutes.supportTicket(reference ?? ""), { signal })).data,
        enabled: reference !== null,
        refetchInterval: SUPPORT_CONSOLE.queueRefreshMs,
        refetchIntervalInBackground: false,
        ...READ_RETRY,
    });

export const useRequesterContext = (reference: string | null) =>
    useQuery({
        queryKey: ticketKeys.requesterContext(reference ?? ""),
        queryFn: async ({ signal }) => requesterContextEnvelopeSchema.parse(await local.get(apiRoutes.requesterContext(reference ?? ""), { signal })).data,
        enabled: reference !== null,
        placeholderData: keepPreviousData,
        staleTime: SUPPORT_CONSOLE.queueRefreshMs,
        ...READ_RETRY,
    });

export const useViewAs = (reference: string) =>
    useMutation({
        mutationFn: async (input: StartViewAsDto) => unwrap(await startViewAs(reference, input)),
    });

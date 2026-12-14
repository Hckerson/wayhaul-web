import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { actOnException } from "@/lib/actions/act-on-exception";
import { claimException } from "@/lib/actions/claim-exception";
import { claimNextException } from "@/lib/actions/claim-next-exception";
import { handOffException } from "@/lib/actions/hand-off-exception";
import { releaseException } from "@/lib/actions/release-exception";
import { retenderLoads } from "@/lib/actions/retender-loads";
import { resolveException } from "@/lib/actions/resolve-exception";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { ActOnExceptionDto, ExceptionDto, HandOffExceptionDto, ResolveExceptionDto, RetenderDto } from "@/lib/contract/schemas";
import { loadKeys } from "@/lib/hooks/use-loads";
import { EXCEPTION_QUEUE, OPS_DASHBOARD } from "@/lib/ops/constants";
import type { ExceptionQuery } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { exceptionEnvelopeSchema, exceptionQueueEnvelopeSchema } from "@/lib/validations/exceptions";
import { coverageRiskEnvelopeSchema, exceptionSummaryEnvelopeSchema } from "@/lib/validations/ops-dashboard";

export const exceptionKeys = {
    all: ["exceptions"] as const,
    list: (query: ExceptionQuery) => ["exceptions", "list", query] as const,
    detail: (exceptionId: string) => ["exceptions", "detail", exceptionId] as const,
    summary: () => ["exceptions", "summary"] as const,
    coverageRisk: () => ["exceptions", "coverage-risk"] as const,
};

const LIVE = { refetchInterval: OPS_DASHBOARD.refreshMs, refetchIntervalInBackground: false, refetchOnWindowFocus: true, staleTime: OPS_DASHBOARD.refreshMs } as const;

export const useExceptionSummary = () =>
    useQuery({
        queryKey: exceptionKeys.summary(),
        queryFn: async ({ signal }) => exceptionSummaryEnvelopeSchema.parse(await local.get(apiRoutes.exceptionSummary(), { signal })).data,
        ...LIVE,
        ...READ_RETRY,
    });

export const useCoverageRisk = () =>
    useInfiniteQuery({
        queryKey: exceptionKeys.coverageRisk(),
        queryFn: async ({ signal, pageParam }) => coverageRiskEnvelopeSchema.parse(await local.get(apiRoutes.coverageRisk({ cursor: pageParam || undefined, limit: OPS_DASHBOARD.pageSize }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        ...LIVE,
        ...READ_RETRY,
    });

export const useRetender = () => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (input: RetenderDto) => unwrap(await retenderLoads(input)),
        onSettled: () => client.invalidateQueries({ queryKey: exceptionKeys.all }),
    });
};

export const useClaimNext = () => {
    const client = useQueryClient();
    return useMutation({ mutationFn: async () => unwrap(await claimNextException()), onSettled: () => client.invalidateQueries({ queryKey: exceptionKeys.all }) });
};

const readException = async (exceptionId: string, signal?: AbortSignal) => exceptionEnvelopeSchema.parse(await local.get(apiRoutes.exception(exceptionId), { signal })).data;

export const useExceptions = (query: ExceptionQuery) =>
    useQuery({
        queryKey: exceptionKeys.list(query),
        queryFn: async ({ signal }) => exceptionQueueEnvelopeSchema.parse(await local.get(apiRoutes.exceptions(query), { signal })).data,
        placeholderData: keepPreviousData,
        refetchInterval: EXCEPTION_QUEUE.pollMs,
        ...READ_RETRY,
    });

export const useException = (exceptionId: string | null) =>
    useQuery({
        queryKey: exceptionKeys.detail(exceptionId ?? ""),
        queryFn: async ({ signal }) => readException(exceptionId ?? "", signal),
        enabled: exceptionId !== null,
        refetchInterval: EXCEPTION_QUEUE.pollMs,
        ...READ_RETRY,
    });

export const usePrefetchException = () => {
    const client = useQueryClient();
    return useCallback(
        (exceptionId: string) => void client.prefetchQuery({ queryKey: exceptionKeys.detail(exceptionId), queryFn: async ({ signal }) => readException(exceptionId, signal), staleTime: EXCEPTION_QUEUE.pollMs }),
        [client],
    );
};

export const useExceptionActions = (exceptionId: string) => {
    const client = useQueryClient();
    const onSuccess = (exception: ExceptionDto) => {
        client.setQueryData(exceptionKeys.detail(exception.id), exception);
        void client.invalidateQueries({ queryKey: loadKeys.detail(exception.loadId) });
    };
    const onSettled = () => client.invalidateQueries({ queryKey: exceptionKeys.all });
    const version = (exception: ExceptionDto) => ({ version: exception.version });
    return {
        claimNext: useMutation({ mutationFn: async () => unwrap(await claimNextException()), onSuccess, onSettled }),
        claim: useMutation({ mutationFn: async (exception: ExceptionDto) => unwrap(await claimException(exceptionId, version(exception))), onSuccess, onSettled }),
        release: useMutation({ mutationFn: async (exception: ExceptionDto) => unwrap(await releaseException(exceptionId, version(exception))), onSuccess, onSettled }),
        handOff: useMutation({ mutationFn: async (input: HandOffExceptionDto) => unwrap(await handOffException(exceptionId, input)), onSuccess, onSettled }),
        act: useMutation({ mutationFn: async (input: ActOnExceptionDto) => unwrap(await actOnException(exceptionId, input)), onSuccess, onSettled }),
        resolve: useMutation({ mutationFn: async (input: ResolveExceptionDto) => unwrap(await resolveException(exceptionId, input)), onSuccess, onSettled }),
    };
};

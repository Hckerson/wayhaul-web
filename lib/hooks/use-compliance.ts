import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { acknowledgeMonitoringEvent, decideCarrierVetting, refreshVettingSource, reviewVettingSignal } from "@/lib/actions/compliance";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { COMPLIANCE_DASHBOARD, VETTING } from "@/lib/compliance/constants";
import type { CarrierVettingDto, MonitoringAcknowledgeInputDto, VettingDecisionInputDto, VettingSignalReviewInputDto } from "@/lib/contract/schemas";
import type { MonitoringQuery, VettingQueueStatus } from "@/lib/types";
import { auditKeys } from "@/lib/hooks/use-admin";
import { loadKeys } from "@/lib/hooks/use-loads";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { loadPageEnvelopeSchema } from "@/lib/validations/freight";
import { carrierVettingEnvelopeSchema, monitoringPageEnvelopeSchema, vettingQueueEnvelopeSchema } from "@/lib/validations/compliance";

export const complianceKeys = {
    status: (org: string | null = null) => ["compliance", "status", org ?? "own"] as const,
    vetting: (carrierId: string) => ["compliance", "vetting", carrierId] as const,
    queue: () => ["compliance", "queue"] as const,
    queueOf: (status: VettingQueueStatus) => ["compliance", "queue", status] as const,
    monitoringAll: () => ["compliance", "monitoring"] as const,
    monitoring: (params: Pick<MonitoringQuery, "acknowledged">) => ["compliance", "monitoring", params] as const,
};

export const useCarrierVetting = (carrierId: string) =>
    useQuery({
        queryKey: complianceKeys.vetting(carrierId),
        queryFn: async ({ signal }) => carrierVettingEnvelopeSchema.parse(await local.get(apiRoutes.carrierVetting(carrierId), { signal })).data,
        staleTime: VETTING.staleMs,
        refetchOnWindowFocus: false,
        ...READ_RETRY,
    });

export const useVettingDecision = (carrierId: string) => {
    const client = useQueryClient();
    const store = (data: CarrierVettingDto) => {
        client.setQueryData(complianceKeys.vetting(carrierId), data);
        void client.invalidateQueries({ queryKey: complianceKeys.queue() });
        void client.invalidateQueries({ queryKey: auditKeys.all() });
    };
    const refresh = useMutation({ mutationFn: async () => unwrap(await refreshVettingSource(carrierId)), onSuccess: store });
    const review = useMutation({ mutationFn: async ({ signalId, input }: { signalId: string; input: VettingSignalReviewInputDto }) => unwrap(await reviewVettingSignal(carrierId, signalId, input)), onSuccess: store });
    const decide = useMutation({ mutationFn: async (input: VettingDecisionInputDto) => unwrap(await decideCarrierVetting(carrierId, input)), onSuccess: store });
    const reload = () => client.invalidateQueries({ queryKey: complianceKeys.vetting(carrierId) });
    return { refresh, review, decide, reload };
};

const LIVE = { refetchInterval: COMPLIANCE_DASHBOARD.refreshMs, refetchOnWindowFocus: true, staleTime: COMPLIANCE_DASHBOARD.refreshMs } as const;

export const useVettingQueue = (status: VettingQueueStatus) =>
    useInfiniteQuery({
        queryKey: complianceKeys.queueOf(status),
        queryFn: async ({ pageParam, signal }) =>
            vettingQueueEnvelopeSchema.parse(await local.get(apiRoutes.vettingQueue({ status, cursor: pageParam || undefined, limit: COMPLIANCE_DASHBOARD.pageSize }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        ...LIVE,
        ...READ_RETRY,
    });

export const useMonitoringEvents = (acknowledged: boolean) =>
    useInfiniteQuery({
        queryKey: complianceKeys.monitoring({ acknowledged }),
        queryFn: async ({ pageParam, signal }) =>
            monitoringPageEnvelopeSchema.parse(await local.get(apiRoutes.monitoringEvents({ acknowledged, cursor: pageParam || undefined, limit: COMPLIANCE_DASHBOARD.pageSize }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        ...LIVE,
        ...READ_RETRY,
    });

export const useAcknowledgeMonitoring = () => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async ({ eventId, input }: { eventId: string; input: MonitoringAcknowledgeInputDto }) => unwrap(await acknowledgeMonitoringEvent(eventId, input)),
        onSettled: () => {
            void client.invalidateQueries({ queryKey: complianceKeys.monitoringAll() });
            void client.invalidateQueries({ queryKey: auditKeys.all() });
        },
    });
};

export const useAffectedLoads = (limit: number) => {
    const params = { affectedByCompliance: true, limit };
    return useQuery({
        queryKey: loadKeys.list(params),
        queryFn: async ({ signal }) => loadPageEnvelopeSchema.parse(await local.get(apiRoutes.loads(params), { signal })).data,
        placeholderData: keepPreviousData,
        ...LIVE,
        ...READ_RETRY,
    });
};

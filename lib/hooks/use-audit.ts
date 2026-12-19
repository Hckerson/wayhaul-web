import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestAuditExport } from "@/lib/actions/request-audit-export";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { AUDIT } from "@/lib/compliance/constants";
import type { LoadExportRequestDto } from "@/lib/contract/schemas";
import { useAuditLog } from "@/lib/hooks/use-admin";
import { EXPORT_RULES } from "@/lib/loads/shipments";
import type { AuditFilters } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { exportJobListEnvelopeSchema } from "@/lib/validations/compliance";

export const auditExportKeys = { list: () => ["exports", "audit"] as const };

export const useOrgAuditLog = (filters: AuditFilters, scopeId?: string) => useAuditLog({ scope: "organisation", scopeId, limit: AUDIT.orgPageSize, ...filters });

export const useAuditExports = (enabled: boolean) =>
    useQuery({
        queryKey: auditExportKeys.list(),
        queryFn: async ({ signal }) => exportJobListEnvelopeSchema.parse(await local.get(apiRoutes.exports("audit"), { signal })).data.items,
        enabled,
        refetchInterval: ({ state }) => (state.data?.some((job) => !EXPORT_RULES.settled.some((status) => status === job.status)) ? EXPORT_RULES.pollMs.job : false),
        ...READ_RETRY,
    });

export const useRequestAuditExport = () => {
    const client = useQueryClient();
    return useMutation({
        mutationFn: async (input: Pick<LoadExportRequestDto, "format" | "auditFilters" | "reason">) => unwrap(await requestAuditExport(input)),
        onSuccess: () => void client.invalidateQueries({ queryKey: auditExportKeys.list() }),
    });
};

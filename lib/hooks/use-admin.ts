import { useInfiniteQuery } from "@tanstack/react-query";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { AuditQuery } from "@/lib/types";
import { READ_RETRY } from "@/lib/utils/action-result";
import { auditLogEnvelopeSchema } from "@/lib/validations/compliance";

export const auditKeys = {
    all: () => ["audit"] as const,
    list: (scope: AuditQuery["scope"], params: Omit<AuditQuery, "scope" | "cursor">) => ["audit", scope, params] as const,
};

export const useAuditLog = ({ scope, ...params }: Omit<AuditQuery, "cursor">) =>
    useInfiniteQuery({
        queryKey: auditKeys.list(scope, params),
        queryFn: async ({ pageParam, signal }) => auditLogEnvelopeSchema.parse(await local.get(apiRoutes.auditLog({ scope, ...params, ...(pageParam ? { cursor: pageParam } : {}) }), { signal })).data,
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor ?? undefined,
        ...READ_RETRY,
    });

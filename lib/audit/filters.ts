import type { z } from "zod";
import { appRoutes } from "@/lib/app-routes";
import type { AuditFilters } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";
import { auditQuerySchema } from "@/lib/validations/compliance";

export type AuditFilterKey = "actor" | "actorType" | "action" | "targetType" | "targetId" | "from" | "to";
export type AuditFilterValues = { [Key in AuditFilterKey]: string | null };

export const AUDIT_FILTER_KEYS: readonly AuditFilterKey[] = ["actor", "actorType", "action", "targetType", "targetId", "from", "to"];
export const NO_AUDIT_FILTERS: AuditFilterValues = { actor: null, actorType: null, action: null, targetType: null, targetId: null, from: null, to: null };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ORG = /^[\w-]{1,64}$/;
type Search = Record<string, string | string[] | undefined>;
const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export const auditFiltersOf = (search: Search) => {
    let adjusted = false;
    const values = { ...NO_AUDIT_FILTERS };
    const { shape } = auditQuerySchema;
    const checks: Record<AuditFilterKey, (raw: string) => boolean> = {
        actor: (raw) => shape.actor.safeParse(raw).success,
        actorType: (raw) => shape.actorType.safeParse(raw).success,
        action: (raw) => shape.action.safeParse(raw).success,
        targetType: (raw) => shape.targetType.safeParse(raw).success,
        targetId: (raw) => shape.targetId.safeParse(raw).success,
        from: (raw) => DAY.test(raw),
        to: (raw) => DAY.test(raw),
    };
    AUDIT_FILTER_KEYS.forEach((key) => {
        const raw = single(search[key]);
        if (!raw) return;
        if (checks[key](raw)) values[key] = raw;
        else adjusted = true;
    });
    const org = single(search.org);
    const job = single(search.export);
    return { values, adjusted, org: org && ORG.test(org) ? org : null, exportId: job && ORG.test(job) ? job : null };
};

const parsed = <T>(schema: z.ZodType<T | undefined>, raw: string | null) => (raw === null ? undefined : schema.safeParse(raw).data);

export const auditQueryOf = (values: AuditFilterValues): AuditFilters => {
    const { shape } = auditQuerySchema;
    return {
        actor: values.actor ?? undefined,
        actorType: parsed(shape.actorType, values.actorType),
        action: parsed(shape.action, values.action),
        targetType: values.targetType ?? undefined,
        targetId: values.targetId ?? undefined,
        from: values.from ? `${values.from}T00:00:00.000Z` : undefined,
        to: values.to ? `${values.to}T23:59:59.999Z` : undefined,
    };
};

export const auditHref = (values: AuditFilterValues, org: string | null) => `${appRoutes.auditLog()}${queryString({ ...auditQueryOf(values), from: values.from ?? undefined, to: values.to ?? undefined, org: org ?? undefined })}`;

export const auditFiltered = (values: AuditFilterValues) => AUDIT_FILTER_KEYS.some((key) => values[key] !== null);

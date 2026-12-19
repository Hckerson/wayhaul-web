import { HTTP_STATUS } from "@/lib/constants";
import { AUDIT } from "@/lib/compliance/constants";
import { AUDIT_MESSAGES, filtered, inScope, retentionFailure, toAuditDto } from "@/lib/mocks/audit-store";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { auditQuerySchema } from "@/lib/validations/compliance";
import { queryOf } from "@/lib/validations/freight";

export const listAuditLog = withCaller(({ path }, _params, caller) => {
    const query = auditQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { scope, scopeId, cursor, limit = AUDIT.pageSize, ...filters } = query.data;
    const visible = inScope(caller, scope, scopeId);
    if (!visible) return fail(HTTP_STATUS.forbidden, AUDIT_MESSAGES.forbidden, path);
    const outside = retentionFailure(filters.from, path);
    if (outside) return outside;
    const matching = filtered(visible, filters);
    const start = cursor ? matching.findIndex((entry) => entry.id === cursor) + 1 : 0;
    const page = matching.slice(start, start + limit);
    const more = start + limit < matching.length;
    return ok(HTTP_STATUS.ok, { items: page.map((entry) => toAuditDto(entry, caller.user.roles)), nextCursor: more ? (page.at(-1)?.id ?? null) : null, retentionYears: AUDIT.retentionYears });
});

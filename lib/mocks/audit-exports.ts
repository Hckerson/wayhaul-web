import { HTTP_STATUS } from "@/lib/constants";
import type { LoadExportRequestDto } from "@/lib/contract/schemas";
import { hasAnyRole } from "@/lib/auth/roles";
import { AUDIT } from "@/lib/compliance/constants";
import { MOCK_AUDIT_EXPORT } from "@/lib/data/mocks/audit";
import { auditEntriesFor, recordCallerAudit, retentionFailure } from "@/lib/mocks/audit-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { fail } from "@/lib/mocks/http";
import { membersOf, notify } from "@/lib/mocks/notify";
import { signedInRecently, withReason } from "@/lib/mocks/profile-views";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import type { MockExport, MockResponse } from "@/lib/types";

type AuditExportRequest = { failure: MockResponse } | { ids: string[]; extra: Pick<MockExport, "format" | "readerRoles"> };

const { messages } = MOCK_AUDIT_EXPORT;

export const auditExportRequest = async (path: string, token: string | undefined, caller: MockCaller, input: LoadExportRequestDto): Promise<AuditExportRequest> => {
    if (caller.staff || !caller.organisation || !hasAnyRole(caller.user.roles, AUDIT.orgReaders)) return { failure: fail(HTTP_STATUS.forbidden, messages.refused, path) };
    if (!(await signedInRecently(token))) return { failure: withReason(fail(HTTP_STATUS.forbidden, messages.reauth, path), REAUTH_REQUIRED) };
    const filters = input.auditFilters ?? {};
    const outside = retentionFailure(filters.from, path);
    if (outside) return { failure: outside };
    const ids = (auditEntriesFor(caller, filters) ?? []).map((entry) => entry.id);
    return { ids, extra: { format: input.format, readerRoles: caller.user.roles } satisfies Pick<MockExport, "format" | "readerRoles"> };
};

export const recordAuditExport = (caller: MockCaller, job: MockExport, reason: string | undefined) => {
    recordCallerAudit(caller, {
        action: "audit_log.exported",
        target: { type: "export", id: job.id, label: job.id },
        reason: reason?.trim() || null,
        changes: [
            { field: "Rows", before: null, after: String(job.loadIds.length) },
            { field: "Format", before: null, after: job.format ?? "csv" },
        ],
    });
    notify(
        membersOf(caller.organisation, AUDIT.orgReaders).filter((userId) => userId !== caller.user.id),
        "auditExported",
        {},
    );
};

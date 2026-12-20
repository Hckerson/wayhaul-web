import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { callerActor, recordAudit, type AuditInput } from "@/lib/mocks/audit-store";
import type { MockCaller } from "@/lib/mocks/freight-access";

export const orgAudit = (caller: MockCaller, organisation: string, input: Pick<AuditInput, "action" | "target" | "reason" | "changes">) =>
    recordAudit(callerActor(caller), {
        ...input,
        scope: "organisation",
        scopeId: organisation,
        organisationId: organisation,
        orgVisible: true,
        organisation: MOCK_ORGANISATIONS[organisation]?.name ?? null,
    });

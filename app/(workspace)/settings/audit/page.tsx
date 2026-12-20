import type { Metadata } from "next";
import AuditWorkspace from "@/components/common/audit-workspace";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { auditFiltersOf } from "@/lib/audit/filters";
import { requireRoles } from "@/lib/auth/guards";
import { hasAnyRole } from "@/lib/auth/roles";
import { AUDIT } from "@/lib/compliance/constants";
import { AUDIT_COPY } from "@/lib/data/audit/copy";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: AUDIT_COPY.meta, robots: { index: false, follow: false } };

export default async function AuditLogPage({ searchParams }: Props) {
    const user = await requireRoles([...AUDIT.orgReaders, ...AUDIT.orgStaffReaders]);
    const { values, adjusted, org } = auditFiltersOf(await searchParams);
    const staff = !hasAnyRole(user.roles, AUDIT.orgReaders);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={AUDIT_COPY.title} />
            <AuditWorkspace initialValues={values} adjusted={adjusted} staff={staff} org={staff ? org : null} />
        </WorkspacePage>
    );
}

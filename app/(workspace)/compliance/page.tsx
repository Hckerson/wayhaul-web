import type { Metadata } from "next";
import ComplianceDashboard from "@/components/common/compliance-dashboard";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";

export const metadata: Metadata = { title: COMPLIANCE_DASHBOARD_COPY.meta, robots: { index: false, follow: false } };

export default async function CompliancePage() {
    await requireRoles(COMPLIANCE_ROLES);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={COMPLIANCE_DASHBOARD_COPY.title} />
            <ComplianceDashboard />
        </WorkspacePage>
    );
}

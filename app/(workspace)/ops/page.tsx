import type { Metadata } from "next";
import OpsDashboard from "@/components/common/ops-dashboard";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { hasAnyRole } from "@/lib/auth/roles";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { OPS_ACTOR_ROLES, OPS_DASHBOARD_ROLES } from "@/lib/ops/constants";

export const metadata: Metadata = { title: OPS_DASHBOARD_COPY.meta, robots: { index: false, follow: false } };

export default async function OperationsPage() {
    const { roles } = await requireRoles(OPS_DASHBOARD_ROLES);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={OPS_DASHBOARD_COPY.title} />
            <OpsDashboard canAct={hasAnyRole(roles, OPS_ACTOR_ROLES)} />
        </WorkspacePage>
    );
}

import type { Metadata } from "next";
import FinanceDashboard from "@/components/common/finance-dashboard";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { FINANCE_ROLES } from "@/lib/finance/constants";

export const metadata: Metadata = { title: FINANCE_COPY.meta, robots: { index: false, follow: false } };

export default async function FinancePage() {
    await requireRoles(FINANCE_ROLES);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={FINANCE_COPY.title} />
            <FinanceDashboard />
        </WorkspacePage>
    );
}

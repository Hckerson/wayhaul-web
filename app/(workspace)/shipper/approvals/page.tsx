import type { Metadata } from "next";
import ApprovalsBoard from "@/components/common/approvals-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { APPROVAL_VIEWS, APPROVER_ROLES } from "@/lib/approvals/constants";
import { requireRoles } from "@/lib/auth/guards";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import { APPROVALS_COPY } from "@/lib/data/approvals/copy";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: APPROVALS_COPY.meta, robots: { index: false, follow: false } };

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

export default async function ApprovalsPage({ searchParams }: Props) {
    const user = await requireRoles(ROLE_GROUPS.shipper);
    const search = await searchParams;
    const decider = hasAnyRole(user.roles, APPROVER_ROLES);
    const asked = APPROVAL_VIEWS.find((view) => view === single(search.view));
    const view = asked && (decider || asked !== "decide") ? asked : decider ? "decide" : "mine";

    return (
        <WorkspacePage>
            <WorkspaceHeading title={APPROVALS_COPY.title} />
            <ApprovalsBoard decider={decider} initialView={view} initialRequest={single(search.request)} />
        </WorkspacePage>
    );
}

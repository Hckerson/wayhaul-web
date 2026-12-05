import type { Metadata } from "next";
import SettlementsBoard from "@/components/common/settlements-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { parseSettlementSearch } from "@/lib/settlements/search";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: SETTLEMENTS_COPY.meta.title, robots: { index: false, follow: false } };

export default async function SettlementsPage({ searchParams }: Props) {
    await requireRoles(CAPABILITY_ROLES.planFleet);
    const { filters, reset } = parseSettlementSearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={SETTLEMENTS_COPY.title} />
            <SettlementsBoard initial={filters} reset={reset} />
        </WorkspacePage>
    );
}

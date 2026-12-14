import type { Metadata } from "next";
import ClaimsBoard from "@/components/common/claims-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import { requireRoles } from "@/lib/auth/guards";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import { CLAIM_ACT_ROLES, CLAIM_READ_ROLES } from "@/lib/claims/constants";
import { claimFiltersOf } from "@/lib/claims/filters";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: CLAIMS_COPY.meta, robots: { index: false, follow: false } };

export default async function ClaimsPage({ searchParams }: Props) {
    const user = await requireRoles(CLAIM_READ_ROLES);
    const { filters, adjusted } = claimFiltersOf(await searchParams);
    const acts = hasAnyRole(user.roles, CLAIM_ACT_ROLES);
    const files = acts && !hasAnyRole(user.roles, ROLE_GROUPS.internal);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={CLAIMS_COPY.title}>
                {files ? (
                    <ButtonLink href={appRoutes.newClaim()} tone="ink" size="sm">
                        {CLAIMS_COPY.file}
                    </ButtonLink>
                ) : null}
            </WorkspaceHeading>
            <ClaimsBoard initialFilters={filters} adjusted={adjusted} acts={acts} />
        </WorkspacePage>
    );
}

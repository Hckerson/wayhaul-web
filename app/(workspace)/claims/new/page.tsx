import type { Metadata } from "next";
import Breadcrumbs from "@/components/common/breadcrumbs";
import ClaimFiling from "@/components/common/claim-filing";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { CLAIM_FILER_ROLES } from "@/lib/claims/constants";
import { CLAIM_FILING_COPY } from "@/lib/data/claims/filing-copy";
import { claimTrail } from "@/lib/navigation/trails";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: CLAIM_FILING_COPY.meta, robots: { index: false, follow: false } };

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() || null;

export default async function NewClaimPage({ searchParams }: Props) {
    await requireRoles(CLAIM_FILER_ROLES);
    const search = await searchParams;

    return (
        <WorkspacePage>
            <Breadcrumbs trail={claimTrail()} current={CLAIM_FILING_COPY.title} />
            <WorkspaceHeading title={CLAIM_FILING_COPY.title} />
            <ClaimFiling loadId={single(search.load)?.toUpperCase() ?? null} itemId={single(search.item)} />
        </WorkspacePage>
    );
}

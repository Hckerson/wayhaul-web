import type { Metadata } from "next";
import Breadcrumbs from "@/components/common/breadcrumbs";
import ClaimRecord from "@/components/common/claim-record";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { CLAIM_READ_ROLES } from "@/lib/claims/constants";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { claimTrail } from "@/lib/navigation/trails";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    params: Promise<{ claimId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { claimId } = await params;
    return { title: fillTemplate(CLAIM_DETAIL_COPY.meta, { id: claimId }), robots: { index: false, follow: false } };
}

export default async function ClaimPage({ params, searchParams }: Props) {
    await requireRoles(CLAIM_READ_ROLES);
    const [{ claimId }, search] = await Promise.all([params, searchParams]);

    return (
        <WorkspacePage>
            <Breadcrumbs trail={claimTrail()} current={claimId} mono />
            <WorkspaceHeading title={claimId} />
            <ClaimRecord claimId={claimId} filed={search.filed === "1"} />
        </WorkspacePage>
    );
}

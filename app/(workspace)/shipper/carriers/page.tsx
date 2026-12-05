import type { Metadata } from "next";
import PreferredCarriersBoard from "@/components/common/preferred-carriers-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { can, CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { PREFERRED_COPY } from "@/lib/data/tenders/copy";
import { readFacilities } from "@/lib/loads/post-read";
import { facilityPlaces } from "@/lib/tenders/view";

export const metadata: Metadata = { title: PREFERRED_COPY.meta.title, robots: { index: false, follow: false } };

export default async function PreferredCarriersPage() {
    const user = await requireRoles(CAPABILITY_ROLES.viewPreferredCarriers);
    const places = facilityPlaces(await readFacilities());

    return (
        <WorkspacePage>
            <WorkspaceHeading title={PREFERRED_COPY.title} />
            <PreferredCarriersBoard admin={can(user.roles, "managePreferredCarriers")} places={places} />
        </WorkspacePage>
    );
}

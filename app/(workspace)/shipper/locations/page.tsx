import type { Metadata } from "next";
import FacilitiesBoard from "@/components/common/facilities-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { FACILITIES_COPY } from "@/lib/data/facilities/copy";
import { parseFacilitySearch } from "@/lib/facilities/search";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: FACILITIES_COPY.meta.title, robots: { index: false, follow: false } };

export default async function LocationsPage({ searchParams }: Props) {
    await requireRoles(CAPABILITY_ROLES.manageFacilities);
    const { filters, reset } = parseFacilitySearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={FACILITIES_COPY.title} />
            <FacilitiesBoard initial={filters} reset={reset} />
        </WorkspacePage>
    );
}

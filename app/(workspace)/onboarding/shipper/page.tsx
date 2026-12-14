import type { Metadata } from "next";
import ShipperOnboarding from "@/components/common/shipper-onboarding";
import WorkspacePage from "@/components/common/workspace-page";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { parseOnboardingSearch } from "@/lib/onboarding/search";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
    title: ONBOARDING_COPY.title,
    robots: { index: false, follow: false },
};

export default async function ShipperOnboardingPage({ searchParams }: Props) {
    await requireRoles([...CAPABILITY_ROLES.postLoads, ...CAPABILITY_ROLES.viewAsOrganisation]);
    const { step, org } = parseOnboardingSearch(await searchParams);

    return (
        <WorkspacePage>
            <ShipperOnboarding initialStep={step} org={org} />
        </WorkspacePage>
    );
}

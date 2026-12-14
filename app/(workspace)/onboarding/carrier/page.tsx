import type { Metadata } from "next";
import CarrierOnboarding from "@/components/common/carrier-onboarding";
import WorkspacePage from "@/components/common/workspace-page";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { parseCarrierSearch } from "@/lib/carrier-onboarding/search";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: CARRIER_COPY.title, robots: { index: false, follow: false } };

export default async function CarrierOnboardingPage({ searchParams }: Props) {
    await requireRoles([...CAPABILITY_ROLES.bookLoad, ...CAPABILITY_ROLES.viewAsOrganisation]);
    const { step, org } = parseCarrierSearch(await searchParams);

    return (
        <WorkspacePage>
            <CarrierOnboarding initialStep={step} org={org} />
        </WorkspacePage>
    );
}

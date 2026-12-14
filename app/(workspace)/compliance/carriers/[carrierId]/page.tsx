import type { Metadata } from "next";
import CarrierVetting from "@/components/common/carrier-vetting";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { vettingTrail } from "@/lib/navigation/trails";

interface Props {
    params: Promise<{ carrierId: string }>;
}

export const metadata: Metadata = { title: VETTING_COPY.meta, robots: { index: false, follow: false } };

export default async function CarrierVettingPage({ params }: Props) {
    await requireRoles(COMPLIANCE_ROLES);
    const { carrierId } = await params;

    return (
        <WorkspacePage>
            <CarrierVetting carrierId={carrierId} trail={vettingTrail()} />
        </WorkspacePage>
    );
}

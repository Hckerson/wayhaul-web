import type { Metadata } from "next";
import { Add } from "@carbon/icons-react";
import ShipperDashboard from "@/components/common/shipper-dashboard";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import { SHIPPER_DASHBOARD_COPY } from "@/lib/data/dashboard/copy";

export const metadata: Metadata = { title: SHIPPER_DASHBOARD_COPY.meta, robots: { index: false, follow: false } };

export default function ShipperDashboardPage() {
    return (
        <WorkspacePage>
            <WorkspaceHeading title={SHIPPER_DASHBOARD_COPY.title}>
                <ButtonLink href={appRoutes.rateEstimator()} tone="outline">
                    {SHIPPER_DASHBOARD_COPY.actions.quote}
                </ButtonLink>
                <ButtonLink href={appRoutes.postLoad()} icon={Add}>
                    {SHIPPER_DASHBOARD_COPY.actions.post}
                </ButtonLink>
            </WorkspaceHeading>
            <ShipperDashboard />
        </WorkspacePage>
    );
}

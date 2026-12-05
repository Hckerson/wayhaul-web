import type { Metadata } from "next";
import { CalendarHeatMap, Search } from "@carbon/icons-react";
import AccountStandingNotice from "@/components/common/account-standing-notice";
import CarrierActiveLoads from "@/components/common/carrier-active-loads";
import CarrierAttention from "@/components/common/carrier-attention";
import CarrierPayOutlook from "@/components/common/carrier-pay-outlook";
import CarrierRecommendations from "@/components/common/carrier-recommendations";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";

export const metadata: Metadata = { title: CARRIER_COPY.meta.title, robots: { index: false, follow: false } };

export default async function CarrierDashboardPage() {
    await requireRoles(CAPABILITY_ROLES.planFleet);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={CARRIER_COPY.title}>
                <ButtonLink href={appRoutes.dispatchBoard()} tone="outline" icon={CalendarHeatMap}>
                    {CARRIER_COPY.plan}
                </ButtonLink>
                <ButtonLink href={appRoutes.loadBoard()} icon={Search}>
                    {CARRIER_COPY.loadBoard}
                </ButtonLink>
            </WorkspaceHeading>
            <AccountStandingNotice capabilities={["book", "bid"]} />
            <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
                <div className="flex min-w-0 flex-col gap-4">
                    <CarrierAttention />
                    <CarrierActiveLoads />
                </div>
                <div className="flex min-w-0 flex-col gap-4">
                    <CarrierPayOutlook />
                    <CarrierRecommendations />
                </div>
            </div>
        </WorkspacePage>
    );
}

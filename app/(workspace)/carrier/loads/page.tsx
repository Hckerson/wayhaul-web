import type { Metadata } from "next";
import { Search } from "@carbon/icons-react";
import AccountStandingNotice from "@/components/common/account-standing-notice";
import CarrierLoadsBoard from "@/components/common/carrier-loads-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { parseCarrierLoadSearch } from "@/lib/carrier/load-search";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: CARRIER_LOADS_COPY.meta.title, robots: { index: false, follow: false } };

export default async function CarrierLoadsPage({ searchParams }: Props) {
    await requireRoles(CAPABILITY_ROLES.planFleet);
    const { filters, reset } = parseCarrierLoadSearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={CARRIER_LOADS_COPY.title}>
                <ButtonLink href={appRoutes.loadBoard()} icon={Search}>
                    {CARRIER_COPY.loadBoard}
                </ButtonLink>
            </WorkspaceHeading>
            <AccountStandingNotice capabilities={["book", "bid"]} />
            <CarrierLoadsBoard initial={filters} reset={reset} />
        </WorkspacePage>
    );
}

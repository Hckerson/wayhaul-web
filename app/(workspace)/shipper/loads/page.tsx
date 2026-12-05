import type { Metadata } from "next";
import { Add, Upload } from "@carbon/icons-react";
import Breadcrumbs from "@/components/common/breadcrumbs";
import ShipmentsBoard from "@/components/common/shipments-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import { readFlags } from "@/lib/flags";
import { SHIPMENTS_COPY } from "@/lib/data/loads/shipments";
import { parseShipmentSearch } from "@/lib/loads/shipment-search";
import { shipmentsTrail } from "@/lib/navigation/trails";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: SHIPMENTS_COPY.meta.title, robots: { index: false, follow: false } };

export default async function ShipmentsPage({ searchParams }: Props) {
    const { filters, reset, exportId } = parseShipmentSearch(await searchParams);
    const { bulkImport } = readFlags();

    return (
        <WorkspacePage>
            <Breadcrumbs trail={shipmentsTrail()} current={SHIPMENTS_COPY.title} />
            <WorkspaceHeading title={SHIPMENTS_COPY.title}>
                {bulkImport ? (
                    <ButtonLink href={appRoutes.bulkImport()} tone="outline" icon={Upload}>
                        {SHIPMENTS_COPY.importLoads}
                    </ButtonLink>
                ) : null}
                <ButtonLink href={appRoutes.postLoad()} icon={Add}>
                    {SHIPMENTS_COPY.post}
                </ButtonLink>
            </WorkspaceHeading>
            <ShipmentsBoard initial={filters} reset={reset} exportId={exportId} canImport={bulkImport} />
        </WorkspacePage>
    );
}

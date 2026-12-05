import type { Metadata } from "next";
import CompareBids from "@/components/common/compare-bids";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { ROLE_GROUPS } from "@/lib/auth/roles";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { readLoad } from "@/lib/loads/server-read";
import { backParam } from "@/lib/navigation/back";
import { bidsTrail } from "@/lib/navigation/trails";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    params: Promise<{ loadId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { loadId } = await params;
    return { title: fillTemplate(BIDS_COPY.meta, { reference: loadId }), robots: { index: false, follow: false } };
}

export default async function LoadBidsPage({ params, searchParams }: Props) {
    const { loadId } = await params;
    await requireRoles(ROLE_GROUPS.shipper);
    const [load, search] = await Promise.all([readLoad(loadId), searchParams]);

    return (
        <WorkspacePage>
            <CompareBids initial={load} trail={bidsTrail(load.id, backParam(search))} />
        </WorkspacePage>
    );
}

import type { Metadata } from "next";
import AmendmentReview from "@/components/common/amendment-review";
import WorkspacePage from "@/components/common/workspace-page";
import { requireUser } from "@/lib/auth/guards";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { readAmendment } from "@/lib/loads/amendment-read";
import { readLoad } from "@/lib/loads/server-read";
import { backParam } from "@/lib/navigation/back";
import { amendmentTrail } from "@/lib/navigation/trails";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    params: Promise<{ loadId: string; amendmentId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { amendmentId } = await params;
    return { title: fillTemplate(AMENDMENT_COPY.meta, { id: amendmentId }), robots: { index: false, follow: false } };
}

export default async function AmendmentPage({ params, searchParams }: Props) {
    const { loadId, amendmentId } = await params;
    const [load, amendment, user, search] = await Promise.all([readLoad(loadId), readAmendment(loadId, amendmentId), requireUser(), searchParams]);

    return (
        <WorkspacePage>
            <AmendmentReview initial={amendment} initialLoad={load} trail={amendmentTrail(user.roles, loadId, backParam(search))} />
        </WorkspacePage>
    );
}

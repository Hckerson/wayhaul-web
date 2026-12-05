import type { Metadata } from "next";
import QuoteDesk from "@/components/common/quote-desk";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { parseDeskSearch } from "@/lib/ops/quote-desk";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: QUOTE_DESK_COPY.meta, robots: { index: false, follow: false } };

export default async function QuoteDeskPage({ searchParams }: Props) {
    await requireRoles(CAPABILITY_ROLES.priceQuotes);
    const initial = parseDeskSearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={QUOTE_DESK_COPY.title} />
            <QuoteDesk initial={initial} />
        </WorkspacePage>
    );
}

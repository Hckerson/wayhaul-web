import type { Metadata } from "next";
import SupportConsole from "@/components/common/support-console";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { parseConsoleSearch } from "@/lib/support/console-search";
import { SUPPORT_ROLES } from "@/lib/support/constants";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: SUPPORT_CONSOLE_COPY.meta, robots: { index: false, follow: false } };

export default async function SupportConsolePage({ searchParams }: Props) {
    await requireRoles(SUPPORT_ROLES);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={SUPPORT_CONSOLE_COPY.title} />
            <SupportConsole initial={parseConsoleSearch(await searchParams)} />
        </WorkspacePage>
    );
}

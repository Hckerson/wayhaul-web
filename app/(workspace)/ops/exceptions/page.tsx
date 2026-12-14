import type { Metadata } from "next";
import ExceptionDesk from "@/components/common/exception-desk";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { EXCEPTION_ROLES } from "@/lib/ops/constants";
import { parseExceptionSearch } from "@/lib/ops/exceptions";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: EXCEPTION_COPY.meta, robots: { index: false, follow: false } };

export default async function ExceptionsPage({ searchParams }: Props) {
    await requireRoles(EXCEPTION_ROLES);
    const initial = parseExceptionSearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={EXCEPTION_COPY.title} />
            <ExceptionDesk initial={initial} />
        </WorkspacePage>
    );
}

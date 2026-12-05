import type { Metadata } from "next";
import ButtonLink from "@/components/ui/button-link";
import SavedBoard from "@/components/common/saved-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { appRoutes } from "@/lib/app-routes";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { SAVED_COPY } from "@/lib/data/saved/copy";

export const metadata: Metadata = { title: SAVED_COPY.meta, robots: { index: false, follow: false } };

export default async function SavedPage() {
    await requireRoles(CAPABILITY_ROLES.bookLoad);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={SAVED_COPY.title}>
                <ButtonLink href={appRoutes.loadBoard()} tone="outline" size="sm">
                    {SAVED_COPY.board}
                </ButtonLink>
            </WorkspaceHeading>
            <SavedBoard />
        </WorkspacePage>
    );
}

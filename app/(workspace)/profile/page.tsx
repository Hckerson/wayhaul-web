import type { Metadata } from "next";
import ProfileBoard from "@/components/common/profile-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireUser } from "@/lib/auth/guards";
import { PROFILE_COPY } from "@/lib/data/profile/copy";

export const metadata: Metadata = { title: PROFILE_COPY.meta, robots: { index: false, follow: false } };

export default async function ProfilePage() {
    await requireUser();

    return (
        <WorkspacePage>
            <WorkspaceHeading title={PROFILE_COPY.title} />
            <ProfileBoard />
        </WorkspacePage>
    );
}

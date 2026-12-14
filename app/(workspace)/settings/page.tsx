import type { Metadata } from "next";
import SettingsBoard from "@/components/common/settings-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireUser } from "@/lib/auth/guards";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";

export const metadata: Metadata = { title: SETTINGS_COPY.meta, robots: { index: false, follow: false } };

export default async function SettingsPage() {
    await requireUser();

    return (
        <WorkspacePage>
            <WorkspaceHeading title={SETTINGS_COPY.title} />
            <SettingsBoard />
        </WorkspacePage>
    );
}

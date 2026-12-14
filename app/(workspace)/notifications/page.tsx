import type { Metadata } from "next";
import Link from "next/link";
import NotificationsFeed from "@/components/common/notifications-feed";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { appRoutes } from "@/lib/app-routes";
import { NOTIFICATIONS_PAGE_COPY as copy } from "@/lib/data/notifications-page";
import { parseNotificationSearch } from "@/lib/notifications/feed";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: copy.meta, robots: { index: false, follow: false } };

export default async function NotificationsPage({ searchParams }: Props) {
    const initial = parseNotificationSearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={copy.title}>
                <Link href={appRoutes.settings()} className="text-text text-xs underline underline-offset-2">
                    {copy.settings}
                </Link>
            </WorkspaceHeading>
            <NotificationsFeed initial={initial} />
        </WorkspacePage>
    );
}

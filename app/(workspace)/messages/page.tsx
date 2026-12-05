import type { Metadata } from "next";
import MessagesBoard from "@/components/common/messages-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { parseThreadSearch } from "@/lib/messaging/view";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: MESSAGING_COPY.meta, robots: { index: false, follow: false } };

export default async function MessagesPage({ searchParams }: Props) {
    const initial = parseThreadSearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={MESSAGING_COPY.title} />
            <MessagesBoard initial={initial} />
        </WorkspacePage>
    );
}

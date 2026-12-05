"use client";
import Conversation from "@/components/common/conversation";
import SectionFailure from "@/components/common/section-failure";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { useLoadThread } from "@/lib/hooks/use-messages";
import { failureFrom } from "@/lib/utils/action-result";

interface Props {
    loadId: string;
    className?: string;
}

const { load: copy } = MESSAGING_COPY;

export default function LoadConversation({ loadId, className = "h-[30rem]" }: Props) {
    const thread = useLoadThread(loadId);

    return (
        <Panel label={copy.label}>
            {thread.data ? (
                <Conversation threadId={thread.data.id} showHeader={false} className={className} />
            ) : thread.isError ? (
                <SectionFailure label={copy.label} failure={failureFrom(thread.error)} onRetry={() => void thread.refetch()} />
            ) : (
                <Skeleton lines={4} />
            )}
        </Panel>
    );
}

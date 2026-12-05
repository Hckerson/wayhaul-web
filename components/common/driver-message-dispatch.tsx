"use client";
import { useState } from "react";
import { Chat } from "@carbon/icons-react";
import Conversation from "@/components/common/conversation";
import Button from "@/components/ui/button";
import Drawer from "@/components/ui/drawer";
import Skeleton from "@/components/ui/skeleton";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { useLoadThread } from "@/lib/hooks/use-messages";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    loadId: string;
}

const { dispatch: copy } = MESSAGING_COPY;

export default function DriverMessageDispatch({ loadId }: Props) {
    const [open, setOpen] = useState(false);
    const thread = useLoadThread(loadId);

    return (
        <>
            <Button tone="outline" icon={Chat} className="min-h-12 w-full" onPress={() => setOpen(true)}>
                {copy.open}
            </Button>
            <Drawer isOpen={open} onOpenChange={setOpen} title={fillTemplate(copy.title, { load: loadId })} side="bottom">
                {thread.data ? <Conversation threadId={thread.data.id} showHeader={false} className="h-[65svh]" /> : <Skeleton lines={4} />}
            </Drawer>
        </>
    );
}

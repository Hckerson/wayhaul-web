"use client";
import { useState } from "react";
import RequesterActivity from "@/components/common/requester-activity";
import RequesterFacts from "@/components/common/requester-facts";
import RequesterLookup from "@/components/common/requester-lookup";
import SectionFailure from "@/components/common/section-failure";
import ViewAsDialog from "@/components/common/view-as-dialog";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useRequesterContext } from "@/lib/hooks/use-tickets";
import { failureFrom } from "@/lib/utils/action-result";

interface Props {
    reference: string;
}

const { requester: copy, viewAs } = SUPPORT_CONSOLE_COPY;

export default function RequesterContext({ reference }: Props) {
    const context = useRequesterContext(reference);
    const [viewing, setViewing] = useState(false);
    const data = context.data;
    const label = data?.user ? `${copy.label}: ${data.user.name}` : copy.label;

    return (
        <Panel label={label}>
            {data ? (
                <div className="flex flex-col gap-4">
                    {data.matched ? (
                        <>
                            <RequesterFacts context={data} />
                            <RequesterActivity context={data} />
                            <div className="border-border flex flex-col gap-1.5 border-t pt-3">
                                <Button tone="outline" size="sm" className="self-start" isDisabled={!data.viewAs.allowed} onPress={() => setViewing(true)}>
                                    {viewAs.open}
                                </Button>
                                {data.viewAs.reason ? <p className="text-text-muted text-xs">{viewAs.refusals[data.viewAs.reason]}</p> : null}
                            </div>
                            {viewing ? <ViewAsDialog reference={reference} members={data.members} writeConsent={data.viewAs.writeConsent} open={viewing} onClose={() => setViewing(false)} /> : null}
                        </>
                    ) : (
                        <RequesterLookup reference={reference} />
                    )}
                </div>
            ) : context.isError ? (
                <SectionFailure label={copy.label} failure={failureFrom(context.error)} onRetry={() => void context.refetch()} />
            ) : (
                <Skeleton lines={5} />
            )}
        </Panel>
    );
}

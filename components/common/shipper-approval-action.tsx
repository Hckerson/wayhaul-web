"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import ReasonDialog from "@/components/common/reason-dialog";
import Button from "@/components/ui/button";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { SHIPPER_DASHBOARD_COPY } from "@/lib/data/dashboard/copy";
import { attentionKeys } from "@/lib/hooks/use-attention";
import { useLoad, useLoadActions } from "@/lib/hooks/use-loads";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    item: AttentionItemDto;
}

type Decision = "Posted" | "Draft";

const { approval: copy } = SHIPPER_DASHBOARD_COPY;

export default function ShipperApprovalAction({ item }: Props) {
    const load = useLoad(item.subjectId);
    const decide = useLoadActions(item.subjectId);
    const client = useQueryClient();
    const announce = useAnnounce();
    const [choice, setChoice] = useState<Decision | null>(null);
    const failure = decide.isError ? failureFrom(decide.error) : null;

    const run = (to: Decision, reason: string | undefined) => {
        if (!load.data) return;
        decide.mutate(
            { to, version: load.data.version, reason },
            {
                onSuccess: () => {
                    setChoice(null);
                    announce({ message: fillTemplate(copy.done[to], { load: item.subjectLabel }) });
                    void client.invalidateQueries({ queryKey: attentionKeys.all });
                },
                onError: (error) => {
                    const kind = failureFrom(error)?.errorClass;
                    if (kind === "conflict" || kind === "precondition") {
                        setChoice(null);
                        announce({ message: copy.decided, tone: "assertive" });
                        void client.invalidateQueries({ queryKey: attentionKeys.all });
                    }
                },
            },
        );
    };

    return (
        <span className="flex flex-wrap items-center gap-2">
            <Button tone="ink" size="sm" className="min-h-11" isDisabled={!load.data} onPress={() => setChoice("Posted")}>
                {copy.approve}
            </Button>
            <Button tone="outline" size="sm" className="min-h-11" isDisabled={!load.data} onPress={() => setChoice("Draft")}>
                {copy.sendBack}
            </Button>
            <ReasonDialog
                isOpen={choice !== null}
                kicker={item.subjectLabel}
                title={fillTemplate(choice === "Draft" ? copy.sendBackTitle : copy.approveTitle, { load: item.subjectLabel })}
                consequence={choice === "Draft" ? copy.sendBackBody : copy.approveBody}
                confirmLabel={choice === "Draft" ? copy.sendBack : copy.approve}
                cancelLabel={copy.keep}
                needsReason={choice === "Draft"}
                pending={decide.isPending}
                failure={failure}
                destructive={choice === "Draft"}
                onClose={() => setChoice(null)}
                onConfirm={(reason) => choice && run(choice, reason)}
            />
        </span>
    );
}

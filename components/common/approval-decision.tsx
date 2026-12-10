"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import ReasonDialog from "@/components/common/reason-dialog";
import Button from "@/components/ui/button";
import { overLimitText } from "@/lib/approvals/view";
import type { ApprovalDecisionResultDto, ApprovalRequestDto } from "@/lib/contract/schemas";
import { APPROVALS_COPY } from "@/lib/data/approvals/copy";
import { useDecideApproval } from "@/lib/hooks/use-approvals";
import { stopMoment } from "@/lib/loads/view";
import type { ActionFailure, ApprovalDecision } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    request: ApprovalRequestDto;
    onDecided: (result: ApprovalDecisionResultDto) => void;
    onMoved: (failure: ActionFailure) => void;
}

const { decide: copy } = APPROVALS_COPY;

export default function ApprovalDecision({ request, onDecided, onMoved }: Props) {
    const describedId = useId();
    const decide = useDecideApproval();
    const [key, setKey] = useState(nanoid);
    const [asking, setAsking] = useState<Exclude<ApprovalDecision, "approve"> | null>(null);
    const failure = decide.isError ? failureFrom(decide.error) : null;
    const amount = formatMoney(request.amount.totalCents, request.amount.currency);

    const run = (decision: ApprovalDecision, reason: string | undefined) =>
        decide.mutate(
            { requestId: request.id, input: { decision, reason, version: request.version, idempotencyKey: key } },
            {
                onSuccess: (result) => {
                    setAsking(null);
                    setKey(nanoid());
                    onDecided(result);
                },
                onError: (error) => {
                    const moved = failureFrom(error);
                    if (!moved || moved.errorClass === "validation") return;
                    setAsking(null);
                    onMoved(moved);
                },
            },
        );

    return (
        <div aria-busy={decide.isPending || undefined} className="flex flex-col gap-3">
            <p id={describedId} className="sr-only">
                {fillTemplate(copy.described, { amount, over: overLimitText(request), deadline: stopMoment(request.deadline, request.subject.timeZone) })}
            </p>
            <div className="flex flex-wrap gap-2">
                <Button tone="ink" className="min-h-11" aria-describedby={describedId} pending={decide.isPending && asking === null} isDisabled={decide.isPending} onPress={() => run("approve", undefined)}>
                    {fillTemplate(copy.approve, { amount })}
                </Button>
                <Button tone="outline" className="min-h-11" aria-describedby={describedId} isDisabled={decide.isPending} onPress={() => setAsking("reject")}>
                    {copy.reject}
                </Button>
                {request.type === "bid" ? null : (
                    <Button tone="quiet" className="min-h-11" isDisabled={decide.isPending} onPress={() => setAsking("requestChanges")}>
                        {copy.changes}
                    </Button>
                )}
            </div>
            <ReasonDialog
                isOpen={asking !== null}
                kicker={request.loadId}
                title={asking === "requestChanges" ? copy.changesTitle : copy.rejectTitle}
                consequence={asking === "requestChanges" ? copy.changesBody : copy.rejectBody}
                confirmLabel={asking === "requestChanges" ? copy.changes : copy.reject}
                cancelLabel={copy.keep}
                needsReason
                pending={decide.isPending}
                failure={failure?.errorClass === "validation" ? failure : null}
                destructive={asking === "reject"}
                onClose={() => {
                    setAsking(null);
                    decide.reset();
                }}
                onConfirm={(reason) => asking && run(asking, reason)}
            />
        </div>
    );
}

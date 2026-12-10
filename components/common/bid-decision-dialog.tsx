"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import { BIDDING } from "@/lib/bids/constants";
import { isLive, overLimit } from "@/lib/bids/view";
import { APPROVALS } from "@/lib/approvals/constants";
import { outcomeMessage } from "@/lib/approvals/view";
import type { BidListDto, BidResultDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { useApprovalRequest, useDecideApproval } from "@/lib/hooks/use-approvals";
import { useBidActions } from "@/lib/hooks/use-bids";
import { useNow } from "@/lib/hooks/use-now";
import { stopMoment } from "@/lib/loads/view";
import type { ActionFailure, BidAsk } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { centsFrom, formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    ask: BidAsk | null;
    list: BidListDto | undefined;
    reference: string;
    timeZone: string;
    onClose: () => void;
    onDone: (message: string, booked: boolean) => void;
    onMoved: (failure: ActionFailure) => void;
}

const { decide: copy, actions, approval, done } = BIDS_COPY;

export default function BidDecisionDialog({ ask, list, reference, timeZone, onClose, onDone, onMoved }: Props) {
    const fieldId = useId();
    const now = useNow();
    const { respond } = useBidActions();
    const decide = useDecideApproval();
    const [key] = useState(nanoid);
    const [amount, setAmount] = useState("");
    const [note, setNote] = useState("");
    const [checked, setChecked] = useState(false);
    const approving = ask?.decision === "approve" || ask?.decision === "reject";
    const request = useApprovalRequest(approving ? (ask?.bid.approval?.requestId ?? null) : null);
    const mutation = approving ? decide : respond;
    const failure = mutation.isError ? failureFrom(mutation.error) : null;
    if (!ask || !list) return null;

    const { bid, decision } = ask;
    const money = (cents: number) => formatMoney(cents, bid.currency);
    const range = bid.range;
    const cents = centsFrom(amount);
    const inRange = cents !== null && range !== null && cents >= range.minCents && cents <= range.maxCents;
    const others = list.items.filter((other) => other.id !== bid.id && isLive(other, now)).length;
    const words = { carrier: bid.carrier.name, reference, amount: money(bid.amountCents), name: bid.approval?.requestedBy ?? "" };
    const reason = note.trim() || undefined;
    const body =
        decision === "accept" && overLimit(bid, list.limitCents)
            ? fillTemplate(copy.accept.overLimit, { ...words, limit: money(list.limitCents ?? 0), approvers: list.approvers.join(", ") || approval.anyApprover, expiry: stopMoment(bid.expiresAt, timeZone) })
            : fillTemplate(decision === "accept" && others === 0 ? copy.accept.bodyAlone : copy[decision].body, words);

    const reasonShort = decision === "reject" && (reason?.length ?? 0) < APPROVALS.reasonMin;
    const onError = (error: Error) => {
        const moved = failureFrom(error);
        if (moved && (moved.errorClass === "conflict" || moved.errorClass === "precondition")) onMoved(moved);
    };
    const settle = {
        onSuccess: ({ bid: after }: BidResultDto) => {
            const named = { ...words, approvers: after.approval?.approvers.join(", ") || approval.anyApprover };
            onDone(fillTemplate(after.state === "PendingApproval" ? done.approvalPending : done[decision], named), after.state === "Accepted");
        },
        onError,
    };

    const confirm = () => {
        if (decision === "approve" || decision === "reject") {
            setChecked(true);
            if (!request.data || reasonShort) return;
            decide.mutate(
                { requestId: request.data.id, input: { decision, version: request.data.version, idempotencyKey: key, reason } },
                { onSuccess: (result) => onDone(outcomeMessage(result), result.outcome === "accepted"), onError },
            );
            return;
        }
        if (decision === "counter" && !inRange) {
            setChecked(true);
            return;
        }
        respond.mutate({ bidId: bid.id, input: { action: decision, version: bid.version, idempotencyKey: key, reason, amountCents: decision === "counter" && cents !== null ? cents : undefined } }, settle);
    };

    return (
        <ConfirmDialog
            isOpen
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            kicker={reference}
            title={fillTemplate(copy[decision].title, words)}
            consequence={body}
            confirmLabel={actions[decision]}
            cancelLabel={actions.cancel}
            onConfirm={confirm}
            pending={mutation.isPending || (approving && request.isPending)}
            destructive={decision === "decline" || decision === "reject"}
            error={failure && failure.errorClass !== "conflict" && failure.errorClass !== "precondition" ? errorMessage(failure) : undefined}
        >
            {decision === "counter" && range ? (
                <Field
                    id={`${fieldId}-amount`}
                    label={copy.counter.amount}
                    hint={fillTemplate(copy.counter.hint, { min: money(range.minCents), max: money(range.maxCents), round: String(bid.round + 1), max_rounds: String(bid.maxRounds) })}
                    error={checked && !inRange ? fillTemplate(copy.counter.invalid, { min: money(range.minCents), max: money(range.maxCents) }) : undefined}
                >
                    {(control) => <Input {...control} inputMode="decimal" unit="$" value={amount} onChange={(event) => setAmount(event.target.value)} />}
                </Field>
            ) : null}
            {decision === "counter" || decision === "decline" || decision === "reject" ? (
                <Field
                    id={`${fieldId}-note`}
                    label={decision === "counter" ? copy.counter.note : decision === "reject" ? copy.reject.reason : copy.decline.reason}
                    error={checked && reasonShort ? copy.reject.short : undefined}
                >
                    {(control) => <Input {...control} value={note} maxLength={BIDDING.noteMax} onChange={(event) => setNote(event.target.value)} />}
                </Field>
            ) : null}
        </ConfirmDialog>
    );
}

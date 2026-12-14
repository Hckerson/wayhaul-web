"use client";
import { nanoid } from "nanoid";
import { useRef, useState } from "react";
import ClaimFinanceDecision from "@/components/common/claim-finance-decision";
import ReasonDialog from "@/components/common/reason-dialog";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { claimDay, effectsText } from "@/lib/claims/view";
import type { ClaimDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { useClaimActions } from "@/lib/hooks/use-claims";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    claim: ClaimDto;
}

const copy = CLAIM_DETAIL_COPY.resolution;

export default function ClaimResolution({ claim }: Props) {
    const { resolve } = useClaimActions(claim.id);
    const announce = useAnnounce();
    const key = useRef(nanoid());
    const [asking, setAsking] = useState<"accept" | "contest" | null>(null);
    const { proposal, decision, currency } = claim;
    const failure = resolve.error ? failureFrom(resolve.error) : null;
    const money = (cents: number) => formatMoney(cents, currency);

    const decide = (choice: "accept" | "contest", reason?: string) =>
        resolve.mutate(
            { decision: choice, reason, version: claim.version, idempotencyKey: key.current },
            {
                onSuccess: (next) => {
                    setAsking(null);
                    key.current = nanoid();
                    announce({ message: choice === "accept" ? fillTemplate(copy.accepted, { effects: effectsText(next.decision?.effects ?? [], currency) }) : copy.contested });
                },
            },
        );

    const body = decision ? (
        <div className="flex flex-col gap-2 text-sm">
            <p className="text-text">{fillTemplate(decision.outcome === "resolved" ? copy.resolved : copy.denied, { amount: money(decision.amountCents), name: decision.by, date: claimDay(decision.at) })}</p>
            <p className="text-text-secondary text-xs">{fillTemplate(copy.reason, { reason: CLAIMS_COPY.reasons[decision.reasonCode] })}</p>
            <p className="text-text-secondary text-xs text-pretty">{decision.note}</p>
            {decision.outcome === "resolved" ? (
                <p className="text-text text-xs">
                    <span className="text-text-muted">{copy.applied}</span> {effectsText(decision.effects, currency)}
                </p>
            ) : null}
        </div>
    ) : proposal ? (
        <div className="flex flex-col gap-2 text-sm">
            <p className="text-text font-mono tabular-nums">{fillTemplate(copy.proposed, { amount: money(proposal.amountCents) })}</p>
            <p className="text-text-secondary text-xs">{fillTemplate(copy.reason, { reason: CLAIMS_COPY.reasons[proposal.reasonCode] })}</p>
            <p className="text-text-secondary text-xs text-pretty">{proposal.note}</p>
            <p className="text-text text-xs">
                <span className="text-text-muted">{copy.effect}</span> {effectsText(proposal.effects, currency)}
            </p>
            {claim.can.accept ? (
                <div className="flex flex-wrap gap-2 pt-1">
                    <Button tone="ink" size="sm" onPress={() => setAsking("accept")}>
                        {fillTemplate(copy.accept, { amount: money(proposal.amountCents) })}
                    </Button>
                    <Button tone="outline" size="sm" onPress={() => setAsking("contest")}>
                        {copy.contest}
                    </Button>
                </div>
            ) : claim.status === "AwaitingResponse" ? (
                <p className="text-text-muted text-xs">{fillTemplate(copy.awaiting, { name: claim.claimant.name })}</p>
            ) : null}
        </div>
    ) : claim.status === "Resolved" || claim.status === "Denied" ? null : (
        <p className="text-text-secondary text-sm text-pretty">{copy.pending[claim.status]}</p>
    );

    return (
        <Panel label={copy.label}>
            <div className="flex flex-col gap-4">
                {body}
                {claim.can.decide ? <ClaimFinanceDecision claim={claim} /> : null}
            </div>
            {proposal ? (
                <>
                    <ConfirmDialog
                        isOpen={asking === "accept"}
                        onOpenChange={(open) => setAsking(open ? "accept" : null)}
                        title={fillTemplate(copy.acceptTitle, { amount: money(proposal.amountCents) })}
                        consequence={effectsText(proposal.effects, currency)}
                        confirmLabel={fillTemplate(copy.accept, { amount: money(proposal.amountCents) })}
                        cancelLabel={copy.keep}
                        onConfirm={() => decide("accept")}
                        pending={resolve.isPending}
                        error={failure ? errorMessage(failure) : undefined}
                    />
                    <ReasonDialog
                        isOpen={asking === "contest"}
                        kicker={claim.id}
                        title={copy.contestTitle}
                        consequence={copy.contestBody}
                        confirmLabel={copy.contest}
                        cancelLabel={copy.keep}
                        needsReason
                        pending={resolve.isPending}
                        failure={failure}
                        onClose={() => setAsking(null)}
                        onConfirm={(reason) => decide("contest", reason)}
                    />
                </>
            ) : null}
        </Panel>
    );
}

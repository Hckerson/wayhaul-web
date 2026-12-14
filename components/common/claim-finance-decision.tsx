"use client";
import { nanoid } from "nanoid";
import { useRef, useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import SegmentedControl from "@/components/ui/segmented-control";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { CLAIM_REASON_CODES, CLAIMS } from "@/lib/claims/constants";
import type { ClaimDto, DecideClaimDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { useClaimActions } from "@/lib/hooks/use-claims";
import type { ClaimReasonCode } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { centsFrom, formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    claim: ClaimDto;
}

type Outcome = DecideClaimDto["outcome"];

const copy = CLAIM_DETAIL_COPY.decide;
const OUTCOMES: readonly Outcome[] = ["propose", "deny"];
const OUTCOME_OPTIONS = OUTCOMES.map((value) => ({ value, label: copy.outcomes[value] }));
const REASON_OPTIONS = CLAIM_REASON_CODES.map((value) => ({ value, label: CLAIMS_COPY.reasons[value] }));

export default function ClaimFinanceDecision({ claim }: Props) {
    const { decide } = useClaimActions(claim.id);
    const announce = useAnnounce();
    const key = useRef(nanoid());
    const [outcome, setOutcome] = useState<Outcome>("propose");
    const [amount, setAmount] = useState("");
    const [reasonCode, setReasonCode] = useState<ClaimReasonCode>("supported");
    const [note, setNote] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const cents = centsFrom(amount);

    const submit = () => {
        const short = note.trim().length < CLAIMS.noteMin;
        if (short || (outcome === "propose" && (cents === null || cents > claim.amountCents))) return setProblem(copy.invalid);
        setProblem(null);
        decide.mutate(
            { outcome, amountCents: outcome === "propose" ? (cents ?? undefined) : undefined, reasonCode, note: note.trim(), version: claim.version, idempotencyKey: key.current },
            {
                onSuccess: () => {
                    key.current = nanoid();
                    setNote("");
                    setAmount("");
                    announce({ message: fillTemplate(copy.sent[outcome], { name: claim.claimant.name }) });
                },
                onError: (error) => {
                    const failure = failureFrom(error);
                    setProblem(failure ? errorMessage(failure) : null);
                },
            },
        );
    };

    return (
        <form
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
            aria-label={copy.label}
            className="border-border flex flex-col gap-3 border-t pt-3"
        >
            <h3 className="haulr-label text-text-muted">{copy.label}</h3>
            <SegmentedControl label={copy.outcome} options={OUTCOME_OPTIONS} value={outcome} onChange={setOutcome} size="sm" className="self-start" />
            {outcome === "propose" ? (
                <Field id={`claim-decide-amount-${claim.id}`} label={copy.amount} hint={fillTemplate(copy.amountHint, { amount: formatMoney(claim.amountCents, claim.currency) })}>
                    {(control) => <Input {...control} inputMode="decimal" unit={claim.currency} value={amount} onChange={(event) => setAmount(event.target.value)} className="max-w-40" />}
                </Field>
            ) : null}
            <Select label={copy.reason} size="sm" options={REASON_OPTIONS} value={reasonCode} onChange={setReasonCode} className="w-64" />
            <Field id={`claim-decide-note-${claim.id}`} label={copy.note} hint={copy.noteHint} error={problem ?? undefined}>
                {(control) => <TextArea {...control} rows={3} maxLength={CLAIMS.reasonMax} value={note} onChange={(event) => setNote(event.target.value)} />}
            </Field>
            <Button type="submit" tone={outcome === "deny" ? "danger" : "ink"} size="sm" className="self-start" pending={decide.isPending}>
                {copy.submit[outcome]}
            </Button>
        </form>
    );
}

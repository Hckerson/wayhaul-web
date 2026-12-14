"use client";
import { useState } from "react";
import VettingDecisionFields from "@/components/common/vetting-decision-fields";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Panel from "@/components/ui/panel";
import { decisionInputOf, EMPTY_DECISION, type DecisionProblems } from "@/lib/compliance/decision";
import { consequenceText, reasonWord, vettingTime } from "@/lib/compliance/view";
import type { CarrierVettingDto, VettingDecisionInputDto } from "@/lib/contract/schemas";
import { DECISION_COPY } from "@/lib/data/compliance/decision-copy";
import { useVettingDecision } from "@/lib/hooks/use-compliance";
import type { VettingDecisionForm } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    vetting: CarrierVettingDto;
}

const copy = DECISION_COPY;

export default function VettingDecision({ vetting }: Props) {
    const { decide, reload } = useVettingDecision(vetting.carrier.id);
    const [form, setForm] = useState<VettingDecisionForm>(EMPTY_DECISION);
    const [problems, setProblems] = useState<DecisionProblems>({});
    const [confirming, setConfirming] = useState<VettingDecisionInputDto | null>(null);
    const [outcome, setOutcome] = useState("");
    const failure = decide.isError ? failureFrom(decide.error) : null;
    const moved = failure?.errorClass === "conflict" || failure?.errorClass === "precondition";
    const failureText = failure ? (failure.errorClass === "precondition" ? errorMessage(failure) : failure.message) : "";
    const last = vetting.lastDecision;

    const review = () => {
        const { input, problems: found } = decisionInputOf(form, vetting);
        setProblems(found);
        decide.reset();
        if (input) setConfirming(input);
    };

    const record = (input: VettingDecisionInputDto) =>
        decide.mutate(input, {
            onSuccess: () => {
                setConfirming(null);
                setForm(EMPTY_DECISION);
                setOutcome(fillTemplate(copy.recorded, { decision: copy.decisions[input.decision].label }));
            },
            onError: (error) => {
                const cause = failureFrom(error)?.errorClass;
                if (cause === "conflict" || cause === "precondition") {
                    setConfirming(null);
                    void reload();
                }
            },
        });

    return (
        <Panel label={copy.label}>
            <p aria-live="polite" className="text-text text-xs empty:hidden">
                {outcome}
            </p>
            {last ? (
                <p className="text-text-secondary text-xs">
                    {fillTemplate(copy.last, { decision: copy.decisions[last.decision].label, name: last.byName, date: vettingTime(last.at), reason: reasonWord(last.reasonCode), note: last.note })}
                </p>
            ) : null}
            {failure && !confirming ? (
                <p role="alert" className="text-error text-xs">
                    {moved ? `${failureText} ${copy.conflict}` : failureText}
                </p>
            ) : null}
            {vetting.decisions.length ? (
                <>
                    <VettingDecisionFields vetting={vetting} form={form} problems={problems} isDisabled={decide.isPending} onChange={(patch) => setForm((current) => ({ ...current, ...patch }))} />
                    <Button tone="ink" className="min-h-11 self-start" pending={decide.isPending} pendingLabel={copy.pending} onPress={review}>
                        {copy.submit}
                    </Button>
                </>
            ) : (
                <p className="text-text-secondary text-xs">{copy.none}</p>
            )}
            <ConfirmDialog
                isOpen={confirming !== null}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setConfirming(null);
                }}
                kicker={vetting.carrier.name}
                title={confirming ? fillTemplate(copy.confirm.title, { decision: copy.decisions[confirming.decision].label, carrier: vetting.carrier.name }) : ""}
                consequence={confirming ? consequenceText(confirming.decision, vetting, confirming.requested) : ""}
                confirmLabel={confirming ? copy.decisions[confirming.decision].label : copy.submit}
                cancelLabel={copy.confirm.cancel}
                pending={decide.isPending}
                destructive={confirming?.decision === "reject" || confirming?.decision === "suspend"}
                error={failure && confirming ? failureText : undefined}
                onConfirm={() => confirming && record(confirming)}
            />
        </Panel>
    );
}

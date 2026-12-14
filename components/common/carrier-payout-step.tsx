"use client";
import { useState } from "react";
import OnboardingConflict from "@/components/common/onboarding-conflict";
import OnboardingStepFrame from "@/components/common/onboarding-step-frame";
import ProcessorFields from "@/components/common/processor-fields";
import ReauthDialog from "@/components/common/reauth-dialog";
import Button from "@/components/ui/button";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { frameOf } from "@/lib/carrier-onboarding/view";
import type { CarrierOnboardingDto, PaymentMethodDto } from "@/lib/contract/schemas";
import { REAUTH_COPY } from "@/lib/data/auth/reauth";
import { PAYOUT_COPY } from "@/lib/data/carrier-onboarding/step-copy";
import type { CarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { useCarrierSteps, usePayoutSetup } from "@/lib/hooks/use-carrier-onboarding";
import { useProfile } from "@/lib/hooks/use-profile";
import { useReauthGate } from "@/lib/hooks/use-reauth-gate";
import { useStepSave } from "@/lib/hooks/use-step-save";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    flow: CarrierFlow;
    data: CarrierOnboardingDto;
}

const copy = PAYOUT_COPY;

export default function CarrierPayoutStep({ flow, data }: Props) {
    const setup = usePayoutSetup();
    const gate = useReauthGate();
    const profile = useProfile();
    const steps = useCarrierSteps();
    const save = useStepSave(flow, "payout");
    const announce = useAnnounce();
    const [method, setMethod] = useState<PaymentMethodDto | null>(data.payout);
    const [replacing, setReplacing] = useState(false);
    const [missing, setMissing] = useState(false);

    const submit = (version = data.version) => {
        if (!method) return setMissing(true);
        if (data.payout?.id === method.id && data.steps.find(({ id }) => id === "payout")?.state === "saved") return flow.advance("payout");
        save.begin();
        steps.payout.mutate(
            { version, methodId: method.id },
            {
                onSuccess: () => {
                    save.settle();
                    flow.advance("payout");
                },
                onError: save.fail,
            },
        );
    };

    const ready = method ? fillTemplate(copy.ready, { label: method.label, last4: method.last4 }) : null;

    return (
        <OnboardingStepFrame
            {...frameOf(flow, data, "payout")}
            intro={copy.intro}
            onSubmit={() => submit()}
            pending={steps.payout.isPending}
            status={
                <>
                    {missing && !method ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {copy.empty}
                        </p>
                    ) : null}
                    {save.conflict ? <OnboardingConflict conflict={save.conflict} rows={[]} pending={steps.payout.isPending} onUseTheirs={save.settle} onKeepMine={() => submit(data.version)} /> : null}
                    {save.error ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {save.error}
                        </p>
                    ) : null}
                </>
            }
        >
            {data.viewAs ? <p className="text-text-muted text-xs">{copy.viewAs}</p> : null}
            {!data.viewAs && method && !replacing ? (
                <div role="status" className="border-signal-success-edge bg-signal-success-wash flex flex-wrap items-center justify-between gap-3 border px-3 py-2.5 text-xs">
                    <span className="text-text">{ready}</span>
                    {data.readOnly ? null : (
                        <Button tone="quiet" size="sm" onPress={() => setReplacing(true)}>
                            {copy.replace}
                        </Button>
                    )}
                </div>
            ) : null}
            {!data.viewAs && !data.readOnly && (!method || replacing) ? (
                <>
                    <p className="text-text-secondary text-xs">{copy.empty}</p>
                    <ProcessorFields
                        setup={setup}
                        onOpenError={(cause, retry) => gate.needsReauth(cause, REAUTH_COPY.actions.payoutMethod, retry)}
                        onResult={(next) => {
                            setMethod(next);
                            setReplacing(false);
                            setMissing(false);
                            announce({ message: fillTemplate(copy.ready, { label: next.label, last4: next.last4 }) });
                        }}
                    />
                </>
            ) : null}
            <ReauthDialog {...gate.dialog} mfa={profile.data?.mfa ?? false} />
        </OnboardingStepFrame>
    );
}

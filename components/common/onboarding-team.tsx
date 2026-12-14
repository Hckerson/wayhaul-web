"use client";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { positionOf } from "@/lib/onboarding/steps";
import { ONBOARDING_STEPS } from "@/lib/onboarding/constants";
import { useState } from "react";
import { Add } from "@carbon/icons-react";
import FacilityEditor from "@/components/common/facility-editor";
import OnboardingConflict from "@/components/common/onboarding-conflict";
import OnboardingInvites from "@/components/common/onboarding-invites";
import OnboardingStepFrame from "@/components/common/onboarding-step-frame";
import Button from "@/components/ui/button";
import type { MemberInvitationSentDto, ShipperOnboardingDto } from "@/lib/contract/schemas";
import { TEAM_COPY } from "@/lib/data/onboarding/step-copy";
import { useFacilities } from "@/lib/hooks/use-facilities";
import type { OnboardingFlow } from "@/lib/hooks/use-onboarding-flow";
import { useOnboardingSteps } from "@/lib/hooks/use-onboarding";
import { useStepSave } from "@/lib/hooks/use-step-save";
import { markOf } from "@/lib/onboarding/view";

interface Props {
    flow: OnboardingFlow;
    data: ShipperOnboardingDto;
}

const copy = TEAM_COPY;

export default function OnboardingTeam({ flow, data }: Props) {
    const [sent, setSent] = useState<MemberInvitationSentDto[]>([]);
    const [adding, setAdding] = useState(0);
    const facilities = useFacilities();
    const steps = useOnboardingSteps();
    const save = useStepSave(flow, "team");
    const listed = facilities.data ?? [];
    const empty = sent.length === 0 && listed.length === 0;

    const finish = (skipped: boolean) => {
        save.begin();
        steps.team.mutate({ version: data.version, skipped }, { onSuccess: () => flow.advance("team"), onError: save.fail });
    };

    return (
        <OnboardingStepFrame
            mark={markOf(data, "team")}
            title={ONBOARDING_COPY.steps.team}
            position={positionOf(ONBOARDING_COPY.stepOf, ONBOARDING_STEPS, "team")}
            focusKey={flow.focusKey}
            intro={copy.intro}
            readOnly={data.readOnly}
            onSubmit={() => finish(empty)}
            onBack={flow.back}
            pending={steps.team.isPending}
            submitLabel={copy.finish}
            extra={
                data.readOnly ? null : (
                    <Button tone="quiet" onPress={() => finish(true)} isDisabled={steps.team.isPending}>
                        {copy.skip}
                    </Button>
                )
            }
            status={
                <>
                    {save.conflict ? <OnboardingConflict conflict={save.conflict} rows={[]} pending={steps.team.isPending} onUseTheirs={save.settle} onKeepMine={() => finish(empty)} /> : null}
                    {save.error ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {save.error}
                        </p>
                    ) : null}
                </>
            }
        >
            {empty ? <p className="text-text-secondary text-xs text-pretty">{copy.emptyHint}</p> : null}
            {data.readOnly ? null : <OnboardingInvites sent={sent} onSent={(invitation) => setSent((current) => [...current, invitation])} />}
            <section aria-labelledby="onboarding-facilities" className="flex flex-col gap-2">
                <h3 id="onboarding-facilities" className="haulr-label text-text-muted">
                    {copy.facilitiesTitle}
                </h3>
                {listed.length ? (
                    <ul className="border-border flex flex-col border-t text-xs">
                        {listed.map((facility) => (
                            <li key={facility.id} className="border-border flex justify-between gap-3 border-b py-2">
                                <span className="text-text truncate">{facility.name}</span>
                                <span className="text-text-muted">{`${facility.city}, ${facility.region}`}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-text-muted text-xs">{copy.noFacilities}</p>
                )}
                {data.readOnly ? null : (
                    <div>
                        <Button tone="outline" size="sm" icon={Add} onPress={() => setAdding((count) => count + 1)}>
                            {copy.addFacility}
                        </Button>
                    </div>
                )}
            </section>
            {adding > 0 ? <FacilityEditor key={adding} facilityId={null} onClose={() => setAdding(0)} /> : null}
        </OnboardingStepFrame>
    );
}

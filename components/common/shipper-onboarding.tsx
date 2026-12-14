"use client";
import OnboardingBilling from "@/components/common/onboarding-billing";
import OnboardingCompany from "@/components/common/onboarding-company";
import OnboardingDone from "@/components/common/onboarding-done";
import OnboardingNotices from "@/components/common/onboarding-notices";
import OnboardingTeam from "@/components/common/onboarding-team";
import WorkspaceHeading from "@/components/common/workspace-heading";
import Button from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import StepList from "@/components/ui/step-list";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { useOnboardingFlow } from "@/lib/hooks/use-onboarding-flow";
import { ONBOARDING_STEPS } from "@/lib/onboarding/constants";
import { stepState } from "@/lib/onboarding/view";
import type { OnboardingStepId } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";

interface Props {
    initialStep: OnboardingStepId | null;
    org: string | null;
}

const copy = ONBOARDING_COPY;

export default function ShipperOnboarding({ initialStep, org }: Props) {
    const flow = useOnboardingFlow(initialStep, org);
    const { query, data, step } = flow;

    if (query.isPending) {
        return (
            <div role="status" className="flex flex-col gap-3">
                <span className="sr-only">{copy.loading}</span>
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    if (!data || !step) {
        const failure = failureFrom(query.error);
        const message = failure?.errorClass === "forbidden" ? copy.errors.forbidden : failure?.errorClass === "not-found" ? copy.errors.missing : copy.errors.load;
        return (
            <div role="alert" className="border-border-dark flex flex-col items-start gap-3 border p-4 text-sm">
                <p className="text-text-secondary">{message}</p>
                <Button tone="outline" onPress={() => query.refetch()}>
                    {copy.errors.retry}
                </Button>
            </div>
        );
    }

    if (flow.finished) return <OnboardingDone data={data} />;

    const items = ONBOARDING_STEPS.map((id) => ({
        id,
        label: copy.steps[id],
        state: stepState(data, id, step),
        reason: copy.lockedReason,
    }));
    const stepProps = { flow, data };

    return (
        <div className="flex flex-col gap-4">
            <WorkspaceHeading title={copy.title} />
            <p className="text-text-secondary max-w-prose text-sm text-pretty">{copy.lede}</p>
            <StepList label={copy.stepsLabel} items={items} stateLabels={copy.stepStates} onSelect={flow.go} />
            <OnboardingNotices data={data} />
            {step === "company" ? <OnboardingCompany key={`company-${data.organisation.id}`} {...stepProps} /> : null}
            {step === "billing" ? <OnboardingBilling key={`billing-${data.organisation.id}`} {...stepProps} /> : null}
            {step === "team" ? <OnboardingTeam key={`team-${data.organisation.id}`} {...stepProps} /> : null}
        </div>
    );
}

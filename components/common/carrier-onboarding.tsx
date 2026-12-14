"use client";
import { useState } from "react";
import CarrierAuthorityStep from "@/components/common/carrier-authority-step";
import CarrierCompanyStep from "@/components/common/carrier-company-step";
import CarrierDocumentsStep from "@/components/common/carrier-documents-step";
import CarrierPayoutStep from "@/components/common/carrier-payout-step";
import CarrierReview from "@/components/common/carrier-review";
import WorkspaceHeading from "@/components/common/workspace-heading";
import Button from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import StepList from "@/components/ui/step-list";
import { CARRIER_STEPS } from "@/lib/carrier-onboarding/constants";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { useCarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { stateIn } from "@/lib/onboarding/steps";
import type { CarrierStepId } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    initialStep: CarrierStepId | null;
    org: string | null;
}

const copy = CARRIER_COPY;

export default function CarrierOnboarding({ initialStep, org }: Props) {
    const flow = useCarrierFlow(initialStep, org);
    const [fixing, setFixing] = useState(false);
    const { query, data, step } = flow;

    if (query.isPending) {
        return (
            <div role="status" className="flex flex-col gap-3">
                <span className="sr-only">{ONBOARDING_COPY.loading}</span>
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    if (!data || !step) {
        const failure = failureFrom(query.error);
        return (
            <div role="alert" className="border-border-dark flex flex-col items-start gap-3 border p-4 text-sm">
                <p className="text-text-secondary">{failure?.errorClass === "not-found" ? ONBOARDING_COPY.errors.missing : ONBOARDING_COPY.errors.load}</p>
                <Button tone="outline" onPress={() => query.refetch()}>
                    {ONBOARDING_COPY.errors.retry}
                </Button>
            </div>
        );
    }

    const fix = (target: CarrierStepId) => {
        setFixing(true);
        flow.go(target);
    };

    if (flow.finished && !fixing) return <CarrierReview data={data} onFix={fix} />;

    const items = CARRIER_STEPS.map((id) => ({ id, label: copy.steps[id], state: stateIn(CARRIER_STEPS, data, id, step), reason: ONBOARDING_COPY.lockedReason }));
    const stepProps = { flow, data };

    return (
        <div className="flex flex-col gap-4">
            <WorkspaceHeading title={copy.title} />
            <p className="text-text-secondary max-w-prose text-sm text-pretty">{copy.lede}</p>
            <StepList label={copy.stepsLabel} items={items} stateLabels={ONBOARDING_COPY.stepStates} onSelect={flow.go} />
            {data.viewAs ? (
                <div role="note" className="border-signal-info-edge bg-signal-info-wash flex flex-col gap-1 border px-3 py-2.5 text-xs">
                    <p className="text-text font-medium">{copy.viewAs.title}</p>
                    <p className="text-text-secondary">{fillTemplate(copy.viewAs.body, { organisation: data.organisation.name })}</p>
                </div>
            ) : null}
            {step === "authority" ? <CarrierAuthorityStep key="authority" {...stepProps} /> : null}
            {step === "company" ? <CarrierCompanyStep key="company" {...stepProps} /> : null}
            {step === "documents" ? <CarrierDocumentsStep key="documents" {...stepProps} /> : null}
            {step === "payout" ? <CarrierPayoutStep key="payout" {...stepProps} /> : null}
            {step === "review" ? <CarrierReview data={data} onFix={fix} flow={flow} /> : null}
        </div>
    );
}

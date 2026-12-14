"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "@carbon/icons-react";
import CarrierReviewItems from "@/components/common/carrier-review-items";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import HudCorners from "@/components/ui/hud-corners";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import { CARRIER_ONBOARDING } from "@/lib/carrier-onboarding/constants";
import type { CarrierOnboardingDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import { REVIEW_COPY } from "@/lib/data/carrier-onboarding/step-copy";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import type { CarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { useCarrierSteps } from "@/lib/hooks/use-carrier-onboarding";
import type { CarrierStepId } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    data: CarrierOnboardingDto;
    onFix: (step: CarrierStepId) => void;
    flow?: CarrierFlow;
}

const copy = REVIEW_COPY;
const when = (iso: string) => dateFormatter(iso, CARRIER_ONBOARDING.dateTimeFormat);

export default function CarrierReview({ data, onFix, flow }: Props) {
    const { compliance } = data;
    const steps = useCarrierSteps();
    const announce = useAnnounce();
    const [confirming, setConfirming] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const seen = useRef(compliance.status);
    const submitted = compliance.submittedAt !== null;
    const asking = compliance.status === "InfoRequested" || compliance.status === "Rejected" || compliance.status === "Suspended";

    useEffect(() => {
        if (seen.current === compliance.status) return;
        seen.current = compliance.status;
        announce({ message: fillTemplate(copy.changed, { status: copy.statuses[compliance.status] }) });
    }, [compliance.status, announce]);

    const fail = (cause: unknown) => {
        const failure = failureFrom(cause);
        setProblem(failure?.errorClass === "conflict" && compliance.submittedAt ? fillTemplate(copy.reviewing, { date: when(compliance.submittedAt) }) : failure ? errorMessage(failure) : ONBOARDING_COPY.errors.save);
    };

    const submit = () => steps.submit.mutate({ version: data.version }, { onSuccess: () => flow?.advance("review"), onError: fail });
    const resubmit = () =>
        steps.resubmit.mutate(
            { version: data.version },
            {
                onSettled: () => setConfirming(false),
                onError: fail,
            },
        );

    return (
        <section aria-labelledby="carrier-review" className="border-border-dark bg-background relative flex flex-col gap-3 border p-4">
            <HudCorners />
            <p className="haulr-label text-text-muted">{copy.region}</p>
            <h2 id="carrier-review" className="text-text text-lg tracking-tight">
                {submitted ? copy.statuses[compliance.status] : CARRIER_COPY.steps.review}
            </h2>
            {submitted ? null : <p className="text-text-secondary text-xs">{copy.intro}</p>}
            {compliance.submittedAt ? <p className="text-text-muted text-xs">{fillTemplate(copy.submittedAt, { date: when(compliance.submittedAt) })}</p> : null}
            {compliance.expectedBy ? <p className="text-text-secondary text-xs">{fillTemplate(copy.expected, { date: when(compliance.expectedBy) })}</p> : null}
            {compliance.reasons.length ? (
                <div className="flex flex-col gap-1 text-xs">
                    <p className="text-text font-medium">{copy.reasons}</p>
                    {compliance.reasons.map((reason) => (
                        <p key={reason} className="text-text-secondary text-pretty">
                            {reason}
                        </p>
                    ))}
                </div>
            ) : null}
            {compliance.status === "Approved" ? <p className="text-signal-success text-xs">{copy.approved}</p> : <p className="text-text-secondary text-xs">{copy.blocked}</p>}
            {compliance.status === "Approved" ? null : <CarrierReviewItems items={compliance.outstanding} readOnly={data.readOnly} onFix={onFix} />}
            {problem ? (
                <p role="alert" className="text-signal-danger text-xs">
                    {problem}
                </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
                {compliance.status === "Approved" ? (
                    <ButtonLink href={appRoutes.carrierHome()} tone="ink" trailing={ArrowRight}>
                        {copy.toDashboard}
                    </ButtonLink>
                ) : null}
                {!submitted && !data.readOnly ? (
                    <Button tone="ink" onPress={submit} pending={steps.submit.isPending} isDisabled={compliance.outstanding.length > 0}>
                        {copy.submit}
                    </Button>
                ) : null}
                {asking && !data.readOnly ? (
                    <Button tone="ink" onPress={() => setConfirming(true)} isDisabled={compliance.outstanding.length > 0}>
                        {copy.resubmit}
                    </Button>
                ) : null}
            </div>
            <ConfirmDialog
                isOpen={confirming}
                onOpenChange={setConfirming}
                title={copy.resubmitTitle}
                consequence={fillTemplate(copy.resubmitBody, { items: compliance.reasons.join(" ") })}
                confirmLabel={copy.resubmit}
                cancelLabel={copy.cancel}
                pending={steps.resubmit.isPending}
                onConfirm={resubmit}
            />
        </section>
    );
}

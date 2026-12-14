"use client";
import CarrierAuthorityResult from "@/components/common/carrier-authority-result";
import ErrorSummary from "@/components/common/error-summary";
import OnboardingConflict from "@/components/common/onboarding-conflict";
import OnboardingStepFrame from "@/components/common/onboarding-step-frame";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import { carrierFieldId, frameOf } from "@/lib/carrier-onboarding/view";
import type { CarrierOnboardingDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { useAuthorityStep, type AuthorityField } from "@/lib/hooks/use-authority-step";
import type { CarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    flow: CarrierFlow;
    data: CarrierOnboardingDto;
}

const copy = CARRIER_COPY.authority;
const id = (field: AuthorityField) => carrierFieldId("authority", field);

export default function CarrierAuthorityStep({ flow, data }: Props) {
    const step = useAuthorityStep(flow, data);
    const { outcome, checks, save } = step;
    const found = outcome?.kind === "found" && outcome.record.status === "active" ? outcome.record : null;
    const unchanged = data.authority !== null && outcome === null && !step.manual && step.numbers.usdot === data.authority.usdot;

    const submit = () => {
        if (step.manual) return step.saveManual();
        if (found) return step.persist({ manual: false, legalName: null });
        if (unchanged) return flow.advance("authority");
        step.runLookup();
    };
    const label = step.manual ? copy.saveManual : found ? copy.confirm : unchanged ? ONBOARDING_COPY.continue : copy.lookup;
    const confirmed = data.authority ? fillTemplate(data.authority.status === "manual" ? copy.manualSaved : copy.confirmed, { name: data.authority.legalName, usdot: data.authority.usdot }) : null;

    return (
        <OnboardingStepFrame
            {...frameOf(flow, data, "authority")}
            intro={copy.intro}
            onSubmit={submit}
            pending={step.lookup.isPending || step.pending}
            submitLabel={label}
            status={
                <>
                    <ErrorSummary
                        problems={checks.problems}
                        attempt={checks.attempt}
                        heading={ONBOARDING_COPY.errors.heading}
                        count={fillTemplate(ONBOARDING_COPY.errors.count, { count: String(checks.problems.length) })}
                        fieldId={id}
                    />
                    {save.conflict ? <OnboardingConflict conflict={save.conflict} rows={[]} pending={step.pending} onUseTheirs={save.settle} onKeepMine={submit} /> : null}
                    {save.error ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {save.error}
                        </p>
                    ) : null}
                </>
            }
        >
            {confirmed && unchanged ? <p className="text-text-secondary text-xs">{confirmed}</p> : null}
            <div className="grid gap-4 sm:grid-cols-2">
                <Field id={id("usdot")} label={copy.usdot} hint={copy.usdotHint} error={checks.errorFor("usdot")}>
                    {(control) => <Input {...control} inputMode="numeric" autoComplete="off" value={step.numbers.usdot} onChange={(event) => step.edit("usdot", event.target.value)} />}
                </Field>
                <Field id={id("mc")} label={copy.mc} hint={copy.mcHint} error={checks.errorFor("mc")}>
                    {(control) => <Input {...control} autoComplete="off" value={step.numbers.mc} onChange={(event) => step.edit("mc", event.target.value)} />}
                </Field>
            </div>
            {step.looking ? (
                <p role="status" className="text-text-muted text-xs">
                    {step.slow ? copy.slow : copy.looking}
                </p>
            ) : null}
            {step.slow ? (
                <div>
                    <Button tone="outline" size="sm" onPress={() => step.setManual(true)}>
                        {copy.manual}
                    </Button>
                </div>
            ) : null}
            {outcome && !step.manual ? <CarrierAuthorityResult outcome={outcome} onManual={() => step.setManual(true)} onReject={() => step.setOutcome(null)} /> : null}
            {step.manual ? (
                <div className="border-border flex flex-col gap-3 border p-3">
                    <p className="haulr-label text-text-muted">{copy.manualTitle}</p>
                    <p className="text-text-secondary text-xs">{copy.manualHint}</p>
                    <Field id={id("legalName")} label={copy.legalName} error={checks.errorFor("legalName")}>
                        {(control) => <Input {...control} autoComplete="organization" value={step.legalName} onChange={(event) => step.setLegalName(event.target.value)} />}
                    </Field>
                </div>
            ) : null}
        </OnboardingStepFrame>
    );
}

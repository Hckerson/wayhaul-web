"use client";
import { useState } from "react";
import CarrierCompanyFields from "@/components/common/carrier-company-fields";
import ErrorSummary from "@/components/common/error-summary";
import OnboardingConflict from "@/components/common/onboarding-conflict";
import OnboardingContacts from "@/components/common/onboarding-contacts";
import OnboardingStepFrame from "@/components/common/onboarding-step-frame";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import { carrierFieldId, companyFormOf, companyInputOf, frameOf } from "@/lib/carrier-onboarding/view";
import type { CarrierOnboardingDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import type { CarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { useCarrierSteps } from "@/lib/hooks/use-carrier-onboarding";
import { useFormProblems } from "@/lib/hooks/use-form-problems";
import { useStepSave } from "@/lib/hooks/use-step-save";
import type { CarrierCompanyField, CarrierCompanyForm } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    flow: CarrierFlow;
    data: CarrierOnboardingDto;
}

const copy = CARRIER_COPY.company;
const id = (field: CarrierCompanyField) => carrierFieldId("company", field);
const summary = (form: CarrierCompanyForm) => ({
    fleet: form.fleetSize,
    equipment: form.equipment.join(", "),
    regions: form.regions.map((region) => CARRIER_COPY.regions[region]).join(", "),
    lanes: form.lanes.join("; "),
});

export default function CarrierCompanyStep({ flow, data }: Props) {
    const [form, setForm] = useState(() => companyFormOf(data.company));
    const checks = useFormProblems<CarrierCompanyField>();
    const save = useStepSave(flow, "company");
    const steps = useCarrierSteps();

    const change = (next: CarrierCompanyForm, field: CarrierCompanyField) => {
        setForm(next);
        checks.clear(field);
    };

    const submit = (version = data.version) => {
        const { input, problems } = companyInputOf(form, version);
        if (!input) return checks.fail(problems);
        checks.reset();
        save.begin();
        steps.company.mutate(input, {
            onSuccess: () => {
                save.settle();
                flow.advance("company");
            },
            onError: save.fail,
        });
    };

    const theirs = summary(companyFormOf(data.company));
    const mine = summary(form);
    const rows = [
        { label: copy.fleet, theirs: theirs.fleet, mine: mine.fleet },
        { label: copy.equipment, theirs: theirs.equipment, mine: mine.equipment },
        { label: copy.regions, theirs: theirs.regions, mine: mine.regions },
        { label: copy.lanes, theirs: theirs.lanes, mine: mine.lanes },
    ];

    return (
        <OnboardingStepFrame
            {...frameOf(flow, data, "company")}
            intro={copy.intro}
            onSubmit={() => submit()}
            pending={steps.company.isPending}
            status={
                <>
                    <ErrorSummary
                        problems={checks.problems}
                        attempt={checks.attempt}
                        heading={ONBOARDING_COPY.errors.heading}
                        count={fillTemplate(ONBOARDING_COPY.errors.count, { count: String(checks.problems.length) })}
                        fieldId={id}
                    />
                    {save.conflict ? (
                        <OnboardingConflict
                            conflict={save.conflict}
                            rows={rows}
                            pending={steps.company.isPending}
                            onUseTheirs={() => {
                                setForm(companyFormOf(data.company));
                                save.settle();
                            }}
                            onKeepMine={() => submit(data.version)}
                        />
                    ) : null}
                    {save.error ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {save.error}
                        </p>
                    ) : null}
                </>
            }
        >
            <OnboardingContacts contacts={form.contacts} fieldId={id("contacts")} error={checks.errorFor("contacts")} onChange={(contacts) => change({ ...form, contacts }, "contacts")} />
            <Field id={id("fleetSize")} label={copy.fleet} error={checks.errorFor("fleetSize")}>
                {(control) => <Input {...control} inputMode="numeric" value={form.fleetSize} onChange={(event) => change({ ...form, fleetSize: event.target.value }, "fleetSize")} />}
            </Field>
            <CarrierCompanyFields form={form} errorFor={checks.errorFor} onChange={change} />
        </OnboardingStepFrame>
    );
}

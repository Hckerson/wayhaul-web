"use client";
import { positionOf } from "@/lib/onboarding/steps";
import { ONBOARDING_STEPS } from "@/lib/onboarding/constants";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useState } from "react";
import OnboardingCompanyFields from "@/components/common/onboarding-company-fields";
import OnboardingConflict from "@/components/common/onboarding-conflict";
import OnboardingStepFrame from "@/components/common/onboarding-step-frame";
import ErrorSummary from "@/components/common/error-summary";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { ShipperOnboardingDto } from "@/lib/contract/schemas";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { COMPANY_COPY } from "@/lib/data/onboarding/step-copy";
import { useFormProblems } from "@/lib/hooks/use-form-problems";
import type { OnboardingFlow } from "@/lib/hooks/use-onboarding-flow";
import { useOnboardingSteps } from "@/lib/hooks/use-onboarding";
import { useStepSave } from "@/lib/hooks/use-step-save";
import { patchDraft, readDraft } from "@/lib/onboarding/draft";
import { companyForm, companyInput, markOf, stepFieldId } from "@/lib/onboarding/view";
import type { CompanyField, CompanyForm } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    flow: OnboardingFlow;
    data: ShipperOnboardingDto;
}

const copy = ONBOARDING_COPY;

const opening = (data: ShipperOnboardingDto) => {
    const draft = readDraft(data.organisation.id);
    const savedAt = markOf(data, "company").savedAt;
    return draft?.company && draft.savedAt > (savedAt ? Date.parse(savedAt) : 0) && !data.readOnly
        ? { form: { ...draft.company, taxId: "" }, restoredAt: draft.savedAt }
        : { form: companyForm(data.company), restoredAt: null };
};

export default function OnboardingCompany({ flow, data }: Props) {
    const [start] = useState(() => opening(data));
    const [form, setForm] = useState<CompanyForm>(start.form);
    const checks = useFormProblems<CompanyField>();
    const save = useStepSave(flow, "company");
    const steps = useOnboardingSteps();
    const announce = useAnnounce();
    const mark = markOf(data, "company");

    useEffect(() => {
        if (start.restoredAt) announce({ message: fillTemplate(copy.restored, { age: formatDistanceToNow(start.restoredAt, { addSuffix: true }) }) });
    }, [start.restoredAt, announce]);

    const change = (next: CompanyForm, field: CompanyField) => {
        setForm(next);
        checks.clear(field);
        if (!data.readOnly)
            patchDraft(data.organisation.id, {
                company: {
                    legalName: next.legalName,
                    line1: next.line1,
                    city: next.city,
                    region: next.region,
                    postalCode: next.postalCode,
                    lanes: next.lanes,
                    volumeBand: next.volumeBand,
                    equipment: next.equipment,
                },
            });
    };

    const submit = (version = data.version) => {
        const { input, problems } = companyInput(form, version);
        if (!input) return checks.fail(problems);
        checks.reset();
        save.begin();
        steps.company.mutate(input, {
            onSuccess: () => {
                save.settle();
                setForm((current) => ({ ...current, taxId: "" }));
                flow.advance("company");
            },
            onError: save.fail,
        });
    };

    const theirs = companyForm(data.company);
    const rows = (["legalName", "line1", "city", "region", "postalCode", "lanes"] as const).map((field) => ({
        label: COMPANY_COPY[field],
        theirs: theirs[field],
        mine: form[field],
    }));

    return (
        <OnboardingStepFrame
            mark={mark}
            title={copy.steps.company}
            position={positionOf(copy.stepOf, ONBOARDING_STEPS, "company")}
            focusKey={flow.focusKey}
            intro={COMPANY_COPY.intro}
            readOnly={data.readOnly}
            onSubmit={() => submit()}
            pending={steps.company.isPending}
            status={
                <>
                    <ErrorSummary
                        problems={checks.problems}
                        attempt={checks.attempt}
                        heading={copy.errors.heading}
                        count={fillTemplate(copy.errors.count, {
                            count: String(checks.problems.length),
                        })}
                        fieldId={(field) => stepFieldId("company", field)}
                    />
                    {save.conflict ? (
                        <OnboardingConflict
                            conflict={save.conflict}
                            rows={rows}
                            pending={steps.company.isPending}
                            onUseTheirs={() => {
                                setForm({ ...theirs, taxId: form.taxId });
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
            <OnboardingCompanyFields
                form={form}
                taxIdLast4={data.company?.taxIdLast4 ?? null}
                errorFor={checks.errorFor}
                onText={(field, value) => {
                    const next = { ...form };
                    next[field] = value;
                    change(next, field);
                }}
                onVolume={(volumeBand) => change({ ...form, volumeBand }, "volumeBand")}
                onEquipment={(equipment) => change({ ...form, equipment }, "equipment")}
            />
        </OnboardingStepFrame>
    );
}

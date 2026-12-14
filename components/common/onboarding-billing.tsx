"use client";
import { positionOf } from "@/lib/onboarding/steps";
import ErrorSummary from "@/components/common/error-summary";
import OnboardingConflict from "@/components/common/onboarding-conflict";
import OnboardingContacts from "@/components/common/onboarding-contacts";
import OnboardingCredit from "@/components/common/onboarding-credit";
import OnboardingPayment from "@/components/common/onboarding-payment";
import OnboardingStepFrame from "@/components/common/onboarding-step-frame";
import RadioGroup from "@/components/ui/radio-group";
import type { ShipperOnboardingDto } from "@/lib/contract/schemas";
import { BILLING_OPTION_LABELS, ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { BILLING_COPY } from "@/lib/data/onboarding/step-copy";
import { useBillingStep } from "@/lib/hooks/use-billing-step";
import type { OnboardingFlow } from "@/lib/hooks/use-onboarding-flow";
import { BILLING_OPTIONS, ONBOARDING_STEPS } from "@/lib/onboarding/constants";
import { contactForms, markOf, stepFieldId } from "@/lib/onboarding/view";
import type { BillingOption, ContactForm } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    flow: OnboardingFlow;
    data: ShipperOnboardingDto;
}

const copy = BILLING_COPY;
const OPTIONS = BILLING_OPTIONS.map((value) => ({ value, ...BILLING_OPTION_LABELS[value] }));
const listed = (list: readonly ContactForm[]) => list.map(({ name, email }) => `${name} <${email}>`).join(", ");
const optionName = (option: BillingOption | null) => (option ? BILLING_OPTION_LABELS[option].label : "");

export default function OnboardingBilling({ flow, data }: Props) {
    const billing = useBillingStep(flow, data);
    const { checks, save, option, pending } = billing;
    const rows = [
        { label: copy.contacts, theirs: listed(contactForms(data.billing.contacts)), mine: listed(billing.contacts) },
        { label: copy.option, theirs: optionName(data.billing.option), mine: optionName(option) },
    ];

    return (
        <OnboardingStepFrame
            mark={markOf(data, "billing")}
            title={ONBOARDING_COPY.steps.billing}
            position={positionOf(ONBOARDING_COPY.stepOf, ONBOARDING_STEPS, "billing")}
            focusKey={flow.focusKey}
            intro={copy.intro}
            readOnly={data.readOnly}
            onSubmit={() => billing.submit()}
            onBack={flow.back}
            pending={pending}
            status={
                <>
                    <ErrorSummary
                        problems={checks.problems}
                        attempt={checks.attempt}
                        heading={ONBOARDING_COPY.errors.heading}
                        count={fillTemplate(ONBOARDING_COPY.errors.count, { count: String(checks.problems.length) })}
                        fieldId={(field) => stepFieldId("billing", field)}
                    />
                    {save.conflict ? <OnboardingConflict conflict={save.conflict} rows={rows} pending={pending} onUseTheirs={billing.takeTheirs} onKeepMine={() => billing.submit(data.version)} /> : null}
                    {save.error ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {save.error}
                        </p>
                    ) : null}
                </>
            }
        >
            <OnboardingContacts contacts={billing.contacts} error={checks.errorFor("contacts")} onChange={billing.changeContacts} />
            <RadioGroup id={stepFieldId("billing", "option")} legend={copy.option} options={OPTIONS} value={option} onChange={billing.choose} columns={2} error={checks.errorFor("option")} isDisabled={data.readOnly} />
            {option === "terms" ? (
                <OnboardingCredit
                    credit={data.billing.credit}
                    company={data.company?.legalName ?? data.organisation.name}
                    version={data.version}
                    unavailable={billing.creditDown}
                    pending={pending}
                    onApply={billing.apply}
                    onPrepay={() => billing.choose("prepay")}
                />
            ) : null}
            {option === "prepay" ? <OnboardingPayment data={data} method={billing.method} onMethod={billing.setMethod} /> : null}
        </OnboardingStepFrame>
    );
}

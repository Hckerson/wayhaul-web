import { useState } from "react";
import type { CreditApplicationInputDto, PaymentMethodDto, ShipperOnboardingDto } from "@/lib/contract/schemas";
import { BILLING_COPY } from "@/lib/data/onboarding/step-copy";
import { useFormProblems } from "@/lib/hooks/use-form-problems";
import type { OnboardingFlow } from "@/lib/hooks/use-onboarding-flow";
import { useOnboardingSteps } from "@/lib/hooks/use-onboarding";
import { useStepSave } from "@/lib/hooks/use-step-save";
import { patchDraft, readDraft } from "@/lib/onboarding/draft";
import { contactForms, contactInputs } from "@/lib/onboarding/view";
import type { BillingOption, ContactForm } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";

export type BillingField = "contacts" | "option";

const copy = BILLING_COPY;

export function useBillingStep(flow: OnboardingFlow, data: ShipperOnboardingDto) {
    const [draft] = useState(() => (data.readOnly ? null : readDraft(data.organisation.id)));
    const [contacts, setContacts] = useState<ContactForm[]>(() => draft?.contacts ?? contactForms(data.billing.contacts));
    const [option, setOption] = useState<BillingOption | null>(draft?.option ?? data.billing.option);
    const [method, setMethod] = useState<PaymentMethodDto | null>(data.billing.method);
    const [creditDown, setCreditDown] = useState(false);
    const checks = useFormProblems<BillingField>();
    const save = useStepSave(flow, "billing");
    const steps = useOnboardingSteps();
    const remember = (next: { contacts?: ContactForm[]; option?: BillingOption | null }) => {
        if (!data.readOnly) patchDraft(data.organisation.id, next);
    };

    const changeContacts = (next: ContactForm[]) => {
        setContacts(next);
        checks.clear("contacts");
        remember({ contacts: next });
    };

    const choose = (next: BillingOption) => {
        setOption(next);
        checks.clear("option");
        remember({ option: next });
    };

    const saveBilling = (chosen: BillingOption, then: (next: ShipperOnboardingDto) => void, version = data.version) => {
        const inputs = contactInputs(contacts);
        if (!inputs) return checks.fail([{ field: "contacts", message: copy.problems.contacts }]);
        checks.reset();
        save.begin();
        const methodId = chosen === "prepay" ? (method?.id ?? null) : null;
        steps.billing.mutate({ version, contacts: inputs, option: chosen, methodId }, { onSuccess: then, onError: save.fail });
    };

    const submit = (version = data.version) => {
        if (!option) return checks.fail([{ field: "option", message: copy.problems.option }]);
        if (option === "prepay" && !method) return checks.fail([{ field: "option", message: copy.problems.method }]);
        if (option === "terms" && !data.billing.credit && !creditDown) return checks.fail([{ field: "option", message: copy.problems.credit }]);
        const advance = () => {
            save.settle();
            flow.advance("billing");
        };
        saveBilling(option, advance, version);
    };

    const apply = (input: CreditApplicationInputDto, done: () => void) =>
        saveBilling("terms", (next) =>
            steps.credit.mutate(
                { ...input, version: next.version },
                {
                    onSuccess: () => {
                        setCreditDown(false);
                        done();
                    },
                    onError: (cause) => {
                        done();
                        if (failureFrom(cause)?.errorClass === "unavailable") setCreditDown(true);
                        else save.fail(cause);
                    },
                },
            ),
        );

    const takeTheirs = () => {
        setContacts(contactForms(data.billing.contacts));
        setOption(data.billing.option);
        save.settle();
    };

    return { contacts, option, method, setMethod, creditDown, checks, save, pending: steps.billing.isPending || steps.credit.isPending, changeContacts, choose, submit, apply, takeTheirs };
}

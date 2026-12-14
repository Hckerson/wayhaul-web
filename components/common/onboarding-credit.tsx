"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import RadioGroup from "@/components/ui/radio-group";
import ErrorSummary from "@/components/common/error-summary";
import type { CreditApplicationInputDto, CreditDecisionDto } from "@/lib/contract/schemas";
import { ONBOARDING_COPY, REVENUE_LABELS } from "@/lib/data/onboarding/copy";
import { CREDIT_COPY } from "@/lib/data/onboarding/step-copy";
import { useFormProblems } from "@/lib/hooks/use-form-problems";
import { REVENUE_BANDS } from "@/lib/onboarding/constants";
import { BLANK_CREDIT, creditInput, stepFieldId } from "@/lib/onboarding/view";
import type { CreditField, CreditForm } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    credit: CreditDecisionDto | null;
    company: string;
    version: number;
    unavailable: boolean;
    pending: boolean;
    onApply: (input: CreditApplicationInputDto, done: () => void) => void;
    onPrepay: () => void;
}

const copy = CREDIT_COPY;
const id = (field: CreditField) => stepFieldId("credit", field);
const REVENUE_OPTIONS = REVENUE_BANDS.map((value) => ({
    value,
    label: REVENUE_LABELS[value],
}));

const decisionText = (credit: CreditDecisionDto) => {
    if (credit.status === "approved")
        return fillTemplate(copy.approved, {
            days: String(credit.termsDays ?? ""),
            limit: formatMoney(credit.limitCents ?? 0, "USD"),
        });
    if (credit.status === "declined") return fillTemplate(copy.declined, { reason: credit.reason ?? "" });
    return copy.pending;
};

export default function OnboardingCredit({ credit, company, version, unavailable, pending, onApply, onPrepay }: Props) {
    const [form, setForm] = useState<CreditForm>(BLANK_CREDIT);
    const [confirming, setConfirming] = useState(false);
    const checks = useFormProblems<CreditField>();
    const set = <K extends CreditField>(field: K, value: CreditForm[K]) => {
        setForm((current) => {
            const next = { ...current };
            next[field] = value;
            return next;
        });
        checks.clear(field);
    };

    if (credit && credit.status !== "unavailable" && !unavailable) {
        const tone =
            credit.status === "declined"
                ? "border-signal-warning-edge bg-signal-warning-wash"
                : credit.status === "approved"
                  ? "border-signal-success-edge bg-signal-success-wash"
                  : "border-signal-info-edge bg-signal-info-wash";
        return (
            <div role="status" aria-live="polite" className={`flex flex-wrap items-center justify-between gap-3 border px-3 py-2.5 text-xs ${tone}`}>
                <span className="text-text text-pretty">{decisionText(credit)}</span>
                {credit.status === "declined" ? (
                    <Button tone="ink" size="sm" onPress={onPrepay}>
                        {copy.declinedAction}
                    </Button>
                ) : null}
            </div>
        );
    }

    const review = () => {
        const { input, problems } = creditInput(form, version);
        if (!input) return checks.fail(problems);
        checks.reset();
        setConfirming(true);
    };

    return (
        <div className="border-border flex flex-col gap-3 border p-3">
            <p className="haulr-label text-text-muted">{copy.title}</p>
            {unavailable ? (
                <p role="alert" className="border-signal-warning-edge bg-signal-warning-wash border px-3 py-2.5 text-xs text-pretty">
                    {copy.unavailable}
                </p>
            ) : null}
            <ErrorSummary
                problems={checks.problems}
                attempt={checks.attempt}
                heading={ONBOARDING_COPY.errors.heading}
                count={fillTemplate(ONBOARDING_COPY.errors.count, {
                    count: String(checks.problems.length),
                })}
                fieldId={id}
            />
            <div className="grid gap-3 sm:grid-cols-2">
                <Field id={id("yearsInBusiness")} label={copy.years} error={checks.errorFor("yearsInBusiness")}>
                    {(control) => <Input {...control} inputMode="numeric" value={form.yearsInBusiness} onChange={(event) => set("yearsInBusiness", event.target.value)} />}
                </Field>
                <Field id={id("bankName")} label={copy.bank} error={checks.errorFor("bankName")}>
                    {(control) => <Input {...control} value={form.bankName} onChange={(event) => set("bankName", event.target.value)} />}
                </Field>
            </div>
            <RadioGroup
                id={id("annualRevenueBand")}
                legend={copy.revenue}
                options={REVENUE_OPTIONS}
                value={form.annualRevenueBand || null}
                onChange={(value) => set("annualRevenueBand", value)}
                columns={2}
                error={checks.errorFor("annualRevenueBand")}
            />
            <div id={id("consent")} tabIndex={-1} className="outline-none">
                <Checkbox isSelected={form.consent} onChange={(consent) => set("consent", consent)} invalid={Boolean(checks.errorFor("consent"))}>
                    {copy.consent}
                </Checkbox>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button tone="ink" onPress={review} pending={pending}>
                    {unavailable ? copy.retry : copy.submit}
                </Button>
            </div>
            <ConfirmDialog
                isOpen={confirming}
                onOpenChange={setConfirming}
                title={copy.confirmTitle}
                consequence={fillTemplate(copy.confirmBody, { company })}
                confirmLabel={copy.confirm}
                cancelLabel={ONBOARDING_COPY.back}
                pending={pending}
                onConfirm={() => {
                    const { input } = creditInput(form, version);
                    if (input) onApply(input, () => setConfirming(false));
                }}
            />
        </div>
    );
}

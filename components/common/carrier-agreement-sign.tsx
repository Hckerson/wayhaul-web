"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import Disclosure from "@/components/ui/disclosure";
import Field from "@/components/ui/field";
import FieldError from "@/components/ui/field-error";
import Input from "@/components/ui/input";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { AGREEMENT_VERSION } from "@/lib/carrier-onboarding/constants";
import { carrierFieldId } from "@/lib/carrier-onboarding/view";
import type { CarrierOnboardingDto } from "@/lib/contract/schemas";
import { AGREEMENT_COPY } from "@/lib/data/carrier-onboarding/step-copy";
import { CARRIER_AGREEMENT } from "@/lib/data/legal/carrier-agreement";
import { useCarrierSteps } from "@/lib/hooks/use-carrier-onboarding";
import { useProfile } from "@/lib/hooks/use-profile";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { shortDay } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { sameSigner } from "@/lib/validations/carrier-onboarding";

interface Props {
    data: CarrierOnboardingDto;
    onSigned: () => void;
}

const copy = AGREEMENT_COPY;
const edition = CARRIER_AGREEMENT.versions[0];

export default function CarrierAgreementSign({ data, onSigned }: Props) {
    const profile = useProfile();
    const steps = useCarrierSteps();
    const announce = useAnnounce();
    const [attested, setAttested] = useState(false);
    const [name, setName] = useState("");
    const [problem, setProblem] = useState<{ field: "attest" | "name" | null; message: string } | null>(null);
    const account = profile.data?.fullName ?? "";
    const describedBy = carrierFieldId("agreement", "text");

    if (data.agreement) {
        const signed = fillTemplate(copy.signed, { name: data.agreement.signerName, date: shortDay(data.agreement.signedAt), version: data.agreement.version });
        return <p className="border-signal-success-edge bg-signal-success-wash border px-3 py-2.5 text-xs">{signed}</p>;
    }

    const sign = () => {
        if (!attested) return setProblem({ field: "attest", message: copy.problems.attest });
        if (!account || !sameSigner(name, account)) return setProblem({ field: "name", message: account ? fillTemplate(copy.mismatch, { name: account }) : copy.problems.name });
        setProblem(null);
        steps.agreement.mutate(
            { version: data.version, agreementVersion: AGREEMENT_VERSION, attested: true, signerName: name },
            {
                onSuccess: (next) => {
                    announce({ message: fillTemplate(copy.signed, { name: next.agreement?.signerName ?? name, date: shortDay(next.agreement?.signedAt ?? new Date().toISOString()), version: AGREEMENT_VERSION }) });
                    onSigned();
                },
                onError: (cause) => {
                    const failure = failureFrom(cause);
                    if (failure?.errorClass === "precondition") setAttested(false);
                    setProblem({ field: null, message: failure?.errorClass === "precondition" ? copy.newer : failure ? errorMessage(failure) : copy.problems.name });
                },
            },
        );
    };

    return (
        <section aria-labelledby={carrierFieldId("agreement", "title")} className="border-border flex flex-col gap-3 border p-3">
            <h3 id={carrierFieldId("agreement", "title")} className="haulr-label text-text-muted">
                {copy.title}
            </h3>
            <p id={describedBy} className="text-text-secondary text-xs">
                {fillTemplate(copy.version, { version: edition.version, date: shortDay(edition.effective) })}
            </p>
            <Disclosure title={copy.read} level={4}>
                <div className="flex max-h-72 flex-col gap-3 overflow-y-auto text-xs">
                    {edition.clauses.map((clause) => (
                        <div key={clause.id} className="flex flex-col gap-1">
                            <p className="text-text font-medium">{clause.title}</p>
                            {clause.body.map((paragraph) => (
                                <p key={paragraph} className="text-text-secondary text-pretty">
                                    {paragraph}
                                </p>
                            ))}
                        </div>
                    ))}
                </div>
            </Disclosure>
            <div id={carrierFieldId("agreement", "attest")} tabIndex={-1} className="outline-none">
                <Checkbox isSelected={attested} onChange={setAttested} invalid={problem?.field === "attest"} aria-describedby={describedBy}>
                    {fillTemplate(copy.attest, { company: data.authority?.legalName ?? data.organisation.name })}
                </Checkbox>
            </div>
            <Field id={carrierFieldId("agreement", "name")} label={copy.name} hint={account ? fillTemplate(copy.nameHint, { name: account }) : undefined} error={problem?.field === "name" ? problem.message : undefined}>
                {(control) => <Input {...control} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />}
            </Field>
            {problem && problem.field !== "name" ? <FieldError id={carrierFieldId("agreement", "attest")} message={problem.message} /> : null}
            <div>
                <Button tone="ink" onPress={sign} pending={steps.agreement.isPending} pendingLabel={copy.signing}>
                    {copy.sign}
                </Button>
            </div>
        </section>
    );
}

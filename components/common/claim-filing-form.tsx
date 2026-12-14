"use client";
import { nanoid } from "nanoid";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import ClaimEvidencePicker from "@/components/common/claim-evidence-picker";
import ClaimSubjectField from "@/components/common/claim-subject-field";
import ErrorSummary from "@/components/common/error-summary";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import RadioGroup from "@/components/ui/radio-group";
import TextArea from "@/components/ui/text-area";
import { appRoutes } from "@/lib/app-routes";
import { CLAIM_EVIDENCE, CLAIMS } from "@/lib/claims/constants";
import { claimDraftStore } from "@/lib/claims/draft";
import { claimFieldId, claimProblems } from "@/lib/claims/filing";
import type { ClaimEligibilityDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_FILING_COPY as copy } from "@/lib/data/claims/filing-copy";
import { CLAIM_TYPES } from "@/lib/enums/claim-type";
import { useClaimDraft } from "@/lib/hooks/use-claim-draft";
import { useCreateClaim } from "@/lib/hooks/use-claims";
import { useDocuments } from "@/lib/hooks/use-documents";
import { useOnline } from "@/lib/hooks/use-online";
import type { ClaimDraft, ClaimField } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { centsFrom, formatMoney } from "@/lib/utils/currency";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    eligibility: ClaimEligibilityDto;
    subjectId: string | null;
}

const TYPE_OPTIONS = CLAIM_TYPES.map((value) => ({ value, label: CLAIMS_COPY.types[value] }));

export default function ClaimFilingForm({ eligibility, subjectId }: Props) {
    const router = useRouter();
    const online = useOnline();
    const draft = useClaimDraft(eligibility.loadId, subjectId);
    const documents = useDocuments(eligibility.loadId);
    const create = useCreateClaim();
    const key = useRef(nanoid());
    const [attempt, setAttempt] = useState(0);
    const [failure, setFailure] = useState<string | null>(null);
    const subject = eligibility.subjects.find((item) => item.itemId === subjectId) ?? null;
    const cap = subject?.amountCents ?? eligibility.maxAmountCents;
    const problems = attempt > 0 ? claimProblems(draft, cap, eligibility.currency, documents.data ?? []) : [];
    const errorOf = (field: ClaimField) => problems.find((problem) => problem.field === field)?.message;
    const update = (patch: Partial<ClaimDraft>) => claimDraftStore.save({ ...draft, ...patch });

    const submit = () => {
        setFailure(null);
        setAttempt((count) => count + 1);
        const cents = centsFrom(draft.amount);
        if (claimProblems(draft, cap, eligibility.currency, documents.data ?? []).length > 0 || !draft.type || cents === null) return;
        if (!online) return setFailure(copy.errors.offline);
        create.mutate(
            { type: draft.type, loadId: eligibility.loadId, amountCents: cents, description: draft.description.trim(), documentIds: draft.documentIds, subjectId: subjectId ?? undefined, idempotencyKey: key.current },
            {
                onSuccess: (claim) => {
                    claimDraftStore.clear();
                    router.push(`${appRoutes.claim(claim.id)}?filed=1`);
                },
                onError: (error) => {
                    const known = failureFrom(error);
                    setFailure(known ? errorMessage(known) : copy.errors.offline);
                },
            },
        );
    };

    return (
        <form noValidate onSubmit={(event) => {
                event.preventDefault();
                submit();
            }} className="flex max-w-2xl flex-col gap-4">
            <ErrorSummary problems={problems} attempt={attempt} heading={copy.errors.heading} count={pluralize(problems.length, copy.errors.count)} fieldId={claimFieldId} />
            {eligibility.subjects.length > 0 ? <ClaimSubjectField eligibility={eligibility} value={subjectId} /> : null}
            <RadioGroup
                id={claimFieldId("type")}
                legend={copy.type}
                options={TYPE_OPTIONS}
                value={draft.type}
                onChange={(type) => update({ type })}
                columns={2}
                error={errorOf("type")}
                isDisabled={subject !== null}
            />
            <Field id={claimFieldId("amount")} label={copy.amount} hint={fillTemplate(copy.amountHint, { amount: formatMoney(cap, eligibility.currency) })} error={errorOf("amount")}>
                {(control) => <Input {...control} inputMode="decimal" unit={eligibility.currency} value={draft.amount} onChange={(event) => update({ amount: event.target.value })} className="max-w-48" />}
            </Field>
            <Field id={claimFieldId("description")} label={copy.description} hint={copy.descriptionHint} error={errorOf("description")}>
                {(control) => <TextArea {...control} rows={4} value={draft.description} onChange={(event) => update({ description: event.target.value })} />}
            </Field>
            <ClaimEvidencePicker
                id={claimFieldId("evidence")}
                loadId={eligibility.loadId}
                required={draft.type ? CLAIM_EVIDENCE[draft.type] : []}
                selected={draft.documentIds}
                onChange={(documentIds) => update({ documentIds })}
                error={errorOf("evidence")}
            />
            {failure ? (
                <p role="alert" className="text-error text-sm">
                    {failure}
                </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" tone="ink" pending={create.isPending} pendingLabel={copy.submitting}>
                    {copy.submit}
                </Button>
                {draft.savedAt ? (
                    <>
                        <span className="text-text-muted text-xs">{fillTemplate(copy.draft, { time: dateFormatter(draft.savedAt, CLAIMS.timeFormat) })}</span>
                        <Button tone="ghost" size="sm" onPress={() => claimDraftStore.clear()}>
                            {copy.discard}
                        </Button>
                    </>
                ) : null}
            </div>
        </form>
    );
}

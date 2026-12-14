import { CLAIM_EVIDENCE, CLAIMS } from "@/lib/claims/constants";
import type { DocumentDto } from "@/lib/contract/schemas";
import { CLAIM_FILING_COPY } from "@/lib/data/claims/filing-copy";
import { LOAD_RECORD_COPY } from "@/lib/data/loads/record-copy";
import type { ClaimDraft, ClaimField, FormProblem } from "@/lib/types";
import { centsFrom, formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

const copy = CLAIM_FILING_COPY.errors;

export const claimFieldId = (field: ClaimField) => `claim-${field}`;

export const claimProblems = (draft: ClaimDraft, capCents: number, currency: string, documents: readonly DocumentDto[]): FormProblem<ClaimField>[] => {
    const cents = centsFrom(draft.amount);
    const attached = documents.filter((document) => draft.documentIds.includes(document.id));
    const missing = draft.type ? CLAIM_EVIDENCE[draft.type].filter((type) => !attached.some((document) => document.type === type)) : [];
    const problems: (FormProblem<ClaimField> | null)[] = [
        draft.type ? null : { field: "type", message: copy.type },
        cents === null ? { field: "amount", message: copy.amount } : cents > capCents ? { field: "amount", message: fillTemplate(copy.amountCap, { amount: formatMoney(capCents, currency) }) } : null,
        draft.description.trim().length < CLAIMS.descriptionMin ? { field: "description", message: copy.description } : null,
        missing.length > 0 ? { field: "evidence", message: fillTemplate(copy.evidence, { types: missing.map((type) => LOAD_RECORD_COPY.documents.types[type]).join(", ") }) } : null,
    ];
    return problems.filter((problem) => problem !== null);
};

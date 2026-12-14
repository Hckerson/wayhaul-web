import type { CompanyDocumentRequirementDto, InsuranceMinimumsDto, OrgDocumentDto } from "@/lib/contract/schemas";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { LOAD_RECORD_COPY } from "@/lib/data/loads/record-copy";
import { DOCUMENTS } from "@/lib/documents/constants";
import { formatMoney } from "@/lib/utils/currency";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const copy = DOCUMENTS_COPY.company;

export const documentDay = (iso: string) => dateFormatter(iso, DOCUMENTS.dayFormat);

export const typeName = (type: OrgDocumentDto["type"]) => LOAD_RECORD_COPY.documents.types[type];

const expiryText = (daysLeft: number, expiresAt: string) => {
    const date = documentDay(expiresAt);
    if (daysLeft === 0) return copy.expiresToday;
    return daysLeft > 0 ? pluralize(daysLeft, copy.expiresIn).replace("{date}", date) : pluralize(-daysLeft, copy.expiredAgo).replace("{date}", date);
};

export const requirementText = ({ status, daysLeft, expiresAt }: CompanyDocumentRequirementDto) => {
    if (daysLeft !== null && expiresAt !== null) return expiryText(daysLeft, expiresAt);
    if (status === "missing") return copy.missingText;
    if (status === "pending") return copy.pendingText;
    return status === "rejected" ? copy.rejectedText : null;
};

export const minimumsText = ({ liabilityCents, cargoCents, currency }: InsuranceMinimumsDto) =>
    fillTemplate(copy.minimums, { liability: formatMoney(liabilityCents, currency), cargo: formatMoney(cargoCents, currency) });

export const reviewText = ({ review }: OrgDocumentDto) => {
    if (!review) return null;
    const reason = review.reason ? copy.reasons[review.reason] : null;
    return [copy.review[review.status], reason, review.note].filter(Boolean).join(" · ");
};

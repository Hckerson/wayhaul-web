import { TIME_MS } from "@/lib/constants";
import type { ComplianceItemDto, ComplianceStatusDto } from "@/lib/contract/schemas";
import { MOCK_CARRIER_REVIEW } from "@/lib/data/mocks/carrier-onboarding";
import { CARRIER_STEPS } from "@/lib/carrier-onboarding/constants";
import type { CarrierRecord } from "@/lib/mocks/carrier-onboarding-store";
import { latestOf, settleCompany } from "@/lib/mocks/company-document-store";
import { attachedMethod } from "@/lib/mocks/payment-setup";
import type { CarrierStepId, CompanyDocumentType } from "@/lib/types";

const iso = (moment: number | null) => (moment === null ? null : new Date(moment).toISOString());
const DOCUMENT_STEPS: readonly CompanyDocumentType[] = ["insuranceCertificate", "w9"];

const documentState = (organisation: string, type: CompanyDocumentType, now: number) => {
    const latest = latestOf(organisation, type);
    return latest ? settleCompany(latest, now) : null;
};

const documentItem = (organisation: string, type: CompanyDocumentType, now: number): ComplianceItemDto | null => {
    const latest = documentState(organisation, type, now);
    if (!latest) return { key: type, step: "documents", reason: null };
    if (latest.review?.status !== "rejected") return null;
    return { key: type, step: "documents", reason: latest.review.note ?? latest.review.reason };
};

const stillRequested = (record: CarrierRecord, item: ComplianceItemDto, now: number) => {
    if (item.key !== "insuranceCertificate" && item.key !== "w9") return true;
    const latest = documentState(record.organisation, item.key, now);
    return !latest || record.requestedAt === null || Date.parse(latest.createdAt) <= record.requestedAt || latest.review?.status === "rejected";
};

export const outstandingOf = (record: CarrierRecord, now = new Date().getTime()): ComplianceItemDto[] => {
    const missing = (key: ComplianceItemDto["key"], step: CarrierStepId, absent: boolean): ComplianceItemDto[] => (absent ? [{ key, step, reason: null }] : []);
    return [
        ...missing("authority", "authority", record.steps.authority.state === "todo"),
        ...missing("company", "company", record.steps.company.state === "todo"),
        ...DOCUMENT_STEPS.flatMap((type) => documentItem(record.organisation, type, now) ?? []),
        ...missing("carrierAgreement", "documents", record.agreement === null),
        ...missing("payout", "payout", record.payoutId === null),
        ...record.requested.filter((item) => stillRequested(record, item, now)),
    ].filter((item, index, all) => all.findIndex((other) => other.key === item.key) === index);
};

export const documentsAccepted = (organisation: string, now = new Date().getTime()) => DOCUMENT_STEPS.every((type) => documentState(organisation, type, now)?.review?.status === "accepted");

export const complianceOf = (record: CarrierRecord): ComplianceStatusDto => {
    const now = new Date().getTime();
    const started = CARRIER_STEPS.some((step) => record.steps[step].state === "saved");
    return {
        status: record.status ?? (started ? "InProgress" : "NotStarted"),
        outstanding: outstandingOf(record, now),
        reasons: record.reasons,
        submittedAt: iso(record.submittedAt),
        expectedBy: iso(record.expectedAt),
        updatedAt: new Date(now).toISOString(),
    };
};

export const decide = (record: CarrierRecord, now: number, manual = false) => {
    const clean = !manual && record.authority?.status === "active" && !record.authority.manualReview && documentsAccepted(record.organisation, now) && attachedMethod(record.organisation, record.payoutId)?.status === "verified";
    record.status = clean ? "Approved" : "PendingReview";
    record.submittedAt = now;
    record.expectedAt = clean ? null : now + MOCK_CARRIER_REVIEW.expectedHours * TIME_MS.hour;
    record.reasons = [];
    record.requested = [];
    record.requestedAt = null;
};

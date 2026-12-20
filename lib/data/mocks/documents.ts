import { MOCK_LOAD_HISTORY } from "@/lib/data/mocks/load-history";
import { MOCK_ONBOARDING_COMPANY_DOCUMENTS } from "@/lib/data/mocks/carrier-onboarding";
import type { MockCompanyDocumentSeed } from "@/lib/types";

const dana = "Dana Okafor";
const ana = "Ana Ruiz";
const ray = "Ray Okoro";
const mara = "Mara Quintero";

const HISTORY_DOCUMENTS = { rateConfirmationLeadHours: 6, rateConfirmationBytes: 176_000, podBytes: 604_000 } as const;

const deliveredAt = (stops: (typeof MOCK_LOAD_HISTORY)[number]["stops"]) => stops.at(-1)?.arrived;

export const MOCK_HISTORY_DOCUMENTS = MOCK_LOAD_HISTORY.flatMap((spec) => {
    const arrived = deliveredAt(spec.stops);
    if (arrived === undefined) return [];
    return [
        { load: spec.id, type: "rateConfirmation", fileName: `rate-confirmation-${spec.id}.pdf`, sizeBytes: HISTORY_DOCUMENTS.rateConfirmationBytes, scanStatus: "clean", by: dana, ageHours: spec.ageHours + HISTORY_DOCUMENTS.rateConfirmationLeadHours },
        { load: spec.id, type: "pod", fileName: `pod-${spec.id}.pdf`, sizeBytes: HISTORY_DOCUMENTS.podBytes, scanStatus: "clean", by: ana, ageHours: arrived - 1 },
    ] as const;
});

export const MOCK_COMPANY_DOCUMENTS: Record<string, readonly MockCompanyDocumentSeed[]> = {
    northline: [{ type: "w9", fileName: "northline-w9-2026.pdf", by: dana, ageDays: 210, review: "accepted" }],
    ridgeway: [
        { type: "insuranceCertificate", fileName: "ridgeway-coi-2025.pdf", by: ray, ageDays: 395, expiresInDays: -30, liabilityCents: 100_000_000, cargoCents: 10_000_000, review: "accepted" },
        { type: "insuranceCertificate", fileName: "ridgeway-coi-2026.pdf", by: ray, ageDays: 356, expiresInDays: 9, liabilityCents: 100_000_000, cargoCents: 10_000_000, review: "accepted" },
        { type: "w9", fileName: "ridgeway-w9.pdf", by: ray, ageDays: 400, review: "accepted" },
        { type: "carrierAgreement", fileName: "haulr-carrier-agreement-ridgeway.pdf", by: ray, ageDays: 400, review: "accepted" },
    ],
    blueMesa: [
        { type: "insuranceCertificate", fileName: "blue-mesa-coi.pdf", by: mara, ageDays: 380, expiresInDays: -15, liabilityCents: 100_000_000, cargoCents: 10_000_000, review: "accepted" },
        { type: "insuranceCertificate", fileName: "blue-mesa-coi-renewal.jpg", by: mara, ageDays: 4, expiresInDays: 361, liabilityCents: 75_000_000, cargoCents: 10_000_000, review: "rejected", reason: "belowMinimum", note: "Auto liability is $750,000; the minimum is $1,000,000." },
        { type: "carrierAgreement", fileName: "haulr-carrier-agreement-blue-mesa.pdf", by: mara, ageDays: 380, review: "accepted" },
    ],
    ...MOCK_ONBOARDING_COMPANY_DOCUMENTS,
};

export const MOCK_DOCUMENT_MESSAGES = {
    refused: "Documents belong to shipper and carrier workspaces",
    uploadRefused: "Only an admin can replace company documents",
    wrongType: "This document is not required for your organisation",
    replaced: "A newer version was uploaded since you opened this page",
    missing: "Document not found",
    notUploaded: "The file has not reached storage yet",
    mismatch: "The stored file does not match what was declared",
    restricted: "Your role cannot download some of these documents",
    zipName: "haulr-documents-{date}.zip",
    auditFields: { version: "Version", expires: "Expires", file: "File" },
} as const;

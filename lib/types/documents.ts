

import type { CompanyDocumentRequirementDto, CompanyUploadRequestDto, DocumentReviewDto, OrgDocumentDto } from "@/lib/contract/schemas";

export type PreviewSource = { kind: "load" } | { kind: "trip"; loadId: string };

export type CompanyDocumentType = CompanyDocumentRequirementDto["type"];

export interface DocumentVaultQuery {
    docType?: OrgDocumentDto["type"];
    load?: string;
    from?: string;
    to?: string;
    party?: string;
    cursor?: string;
    limit?: number;
}

export type DocumentVaultFilterKey = "docType" | "load" | "from" | "to" | "party";

export interface DocumentVaultFilters {
    docType: OrgDocumentDto["type"] | null;
    load: string | null;
    from: string | null;
    to: string | null;
    party: string | null;
}

export interface MockCompanyDocument {
    id: string;
    organisation: string;
    type: CompanyDocumentType;
    fileName: string;
    contentType: OrgDocumentDto["contentType"];
    sizeBytes: number;
    scanStatus: OrgDocumentDto["scanStatus"];
    version: number;
    uploadedByName: string;
    createdAt: string;
    expiresAt: string | null;
    liabilityCents: number | null;
    cargoCents: number | null;
    review: DocumentReviewDto | null;
    reviewAt: number | null;
}

export interface MockCompanyDocumentSeed {
    type: CompanyDocumentType;
    fileName: string;
    by: string;
    ageDays: number;
    expiresInDays?: number;
    liabilityCents?: number;
    cargoCents?: number;
    review: DocumentReviewDto["status"];
    reason?: NonNullable<DocumentReviewDto["reason"]>;
    note?: string;
}

export type CompanyDocumentSpec = Pick<CompanyUploadRequestDto, "type" | "fileName" | "contentType" | "sizeBytes"> & {
    uploadedByName: string;
    expiresAt?: string | null;
    liabilityCents?: number | null;
    cargoCents?: number | null;
    review?: DocumentReviewDto | null;
};

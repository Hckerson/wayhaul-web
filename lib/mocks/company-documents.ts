import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { hasAnyRole } from "@/lib/auth/roles";
import { MOCK_DOCUMENT_MESSAGES } from "@/lib/data/mocks/documents";
import { MOCK_FREIGHT } from "@/lib/data/mocks/loads";
import { COMPANY_DOCUMENTS, COMPANY_TYPES, COMPANY_UPLOAD_ROLES, VAULT_ROLES } from "@/lib/documents/constants";
import { DOCUMENT_RULES } from "@/lib/loads/constants";
import { recordCallerAudit } from "@/lib/mocks/audit-store";
import { companyStore, latestOf, orgDocumentOf, requirementOf } from "@/lib/mocks/company-document-store";
import { SIGNATURES } from "@/lib/mocks/documents";
import { fail, ok } from "@/lib/mocks/http";
import type { MockCompanyDocument } from "@/lib/types";
import { companyUploadSchema } from "@/lib/validations/documents";

const DAY_END = "T23:59:59.000Z";

export const vaultOrganisation = (caller: MockCaller) =>
    !caller.staff && caller.organisation && caller.side && hasAnyRole(caller.user.roles, VAULT_ROLES) ? { organisation: caller.organisation, side: caller.side } : null;

const refused = (path: string) => fail(HTTP_STATUS.forbidden, MOCK_DOCUMENT_MESSAGES.refused, path);

export const companyDocuments = withCaller(({ path }, _params, caller) => {
    const scope = vaultOrganisation(caller);
    if (!scope) return refused(path);
    const now = new Date().getTime();
    return ok(HTTP_STATUS.ok, {
        items: COMPANY_TYPES[scope.side].map((type) => requirementOf(caller, scope.organisation, type, now)),
        reminderDays: [...COMPANY_DOCUMENTS.reminderDays],
        checkedAt: new Date(now).toISOString(),
    });
});

export const requestCompanyUpload = withCaller(({ path, body }, _params, caller) => {
    const scope = vaultOrganisation(caller);
    if (!scope) return refused(path);
    if (!hasAnyRole(caller.user.roles, COMPANY_UPLOAD_ROLES)) return fail(HTTP_STATUS.forbidden, MOCK_DOCUMENT_MESSAGES.uploadRefused, path);
    const input = companyUploadSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    if (!COMPANY_TYPES[scope.side].some((type) => type === input.data.type)) return fail(HTTP_STATUS.unprocessable, MOCK_DOCUMENT_MESSAGES.wrongType, path);

    const latest = latestOf(scope.organisation, input.data.type);
    if ((latest?.id ?? null) !== input.data.replaces) {
        return fail(HTTP_STATUS.preconditionFailed, MOCK_DOCUMENT_MESSAGES.replaced, path, undefined, { changedBy: latest?.uploadedByName ?? null, changedAt: latest?.createdAt ?? null });
    }

    const now = new Date().getTime();
    const document: MockCompanyDocument = {
        id: `cdoc_${nanoid()}`,
        organisation: scope.organisation,
        type: input.data.type,
        fileName: input.data.fileName,
        contentType: input.data.contentType,
        sizeBytes: input.data.sizeBytes,
        scanStatus: "awaitingUpload",
        version: (latest?.version ?? 0) + 1,
        uploadedByName: caller.user.name,
        createdAt: new Date(now).toISOString(),
        expiresAt: input.data.expiresOn ? `${input.data.expiresOn}${DAY_END}` : null,
        liabilityCents: input.data.liabilityCents ?? null,
        cargoCents: input.data.cargoCents ?? null,
        review: null,
        reviewAt: null,
    };
    companyStore().documents.set(document.id, document);
    return ok(HTTP_STATUS.created, {
        document: orgDocumentOf(caller, document, null),
        uploadUrl: `${MOCK_FREIGHT.uploadHost}/${document.id}`,
        expiresAt: new Date(now + DOCUMENT_RULES.signedUrlSeconds * TIME_MS.second).toISOString(),
    });
});

export const completeCompanyUpload = withCaller(({ path }, { documentId }, caller) => {
    const scope = vaultOrganisation(caller);
    const store = companyStore();
    const document = store.documents.get(documentId);
    if (!scope || !document || document.organisation !== scope.organisation || document.scanStatus !== "awaitingUpload" || document.uploadedByName !== caller.user.name) {
        return fail(HTTP_STATUS.notFound, MOCK_DOCUMENT_MESSAGES.missing, path);
    }
    const stored = store.blobs.get(documentId);
    if (!stored) return fail(HTTP_STATUS.conflict, MOCK_DOCUMENT_MESSAGES.notUploaded, path);
    if (stored.length !== document.sizeBytes || !SIGNATURES[document.contentType].every((byte, index) => stored[index] === byte)) {
        document.scanStatus = "rejected";
        return fail(HTTP_STATUS.unprocessable, MOCK_DOCUMENT_MESSAGES.mismatch, path);
    }
    document.scanStatus = "pending";
    document.review = { status: "pending", reason: null, note: null, reviewedAt: null };
    document.reviewAt = new Date().getTime() + COMPANY_DOCUMENTS.reviewSeconds * TIME_MS.second;
    const fields = MOCK_DOCUMENT_MESSAGES.auditFields;
    recordCallerAudit(caller, {
        action: "company_document.uploaded",
        target: { type: "companyDocument", id: document.id, label: document.fileName },
        reason: null,
        changes: [
            { field: fields.version, before: document.version > 1 ? String(document.version - 1) : null, after: String(document.version) },
            { field: fields.file, before: null, after: document.fileName },
            ...(document.expiresAt ? [{ field: fields.expires, before: null, after: document.expiresAt.slice(0, 10) }] : []),
        ],
    });
    return ok(HTTP_STATUS.ok, orgDocumentOf(caller, document, null));
});

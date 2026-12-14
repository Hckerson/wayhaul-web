import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { documentDtoSchema, uploadRequestDtoSchema, type DocumentDto } from "@/lib/contract/schemas";
import { MOCK_FREIGHT } from "@/lib/data/mocks/loads";
import { hasAnyRole } from "@/lib/auth/roles";
import { COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { VAULT_ROLES } from "@/lib/documents/constants";
import { DOCUMENT_RULES } from "@/lib/loads/constants";
import { canOpenCompany, companyStore, settleCompany } from "@/lib/mocks/company-document-store";
import { FREIGHT_MESSAGES, loadMissing, recordEvent, visibleLoad, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import type { MockDocument } from "@/lib/types";

const DOCUMENT_MESSAGES = {
    missing: "Document not found",
    notUploaded: "The file has not reached storage yet",
    mismatch: "The stored file does not match what was declared",
    notReady: "The document is still being checked",
} as const;

export const SIGNATURES: Record<DocumentDto["contentType"], readonly number[]> = {
    "application/pdf": [0x25, 0x50, 0x44, 0x46],
    "image/jpeg": [0xff, 0xd8, 0xff],
    "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

const settle = (document: Pick<DocumentDto, "id" | "scanStatus">, now: number) => {
    const cleanAt = freightStore().scans.get(document.id);
    if (document.scanStatus === "pending" && cleanAt !== undefined && cleanAt <= now) document.scanStatus = "clean";
};

export const settled = (document: MockDocument, now: number) => {
    settle(document, now);
    return document;
};

const expiresAt = (now: number) => new Date(now + DOCUMENT_RULES.signedUrlSeconds * TIME_MS.second).toISOString();

const storageUrl = (documentId: string) => `${MOCK_FREIGHT.uploadHost}/${documentId}`;

const PREVIEW_QUERY = "inline=1";

export const listDocuments = withCaller(({ path }, { loadId }, caller) => {
    const load = visibleLoad(caller, loadId);
    if (!load) return loadMissing(path);

    const now = new Date().getTime();
    const documents = [...freightStore().documents.values()]
        .filter((document) => document.loadId === load.id && document.scanStatus !== "awaitingUpload")
        .map((document) => settled(document, now))
        .sort((first, second) => first.type.localeCompare(second.type) || second.version - first.version);
    return ok(HTTP_STATUS.ok, documents.map((document) => documentDtoSchema.parse(document)));
});

export const requestUpload = withCaller(({ path, body }, { loadId }, caller) => {
    const load = visibleLoad(caller, loadId, "uploadDocument");
    if (!load) return loadMissing(path);
    const input = uploadRequestDtoSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);

    const store = freightStore();
    const earlier = [...store.documents.values()].filter(
        (document) => document.loadId === load.id && document.type === input.data.type && document.scanStatus !== "awaitingUpload",
    ).length;
    const now = new Date().getTime();
    const document: MockDocument = {
        ...input.data,
        id: nanoid(),
        loadId: load.id,
        scanStatus: "awaitingUpload",
        version: earlier + 1,
        uploadedByName: caller.user.name,
        createdAt: new Date(now).toISOString(),
    };
    store.documents.set(document.id, document);
    return ok(HTTP_STATUS.created, { document: documentDtoSchema.parse(document), uploadUrl: storageUrl(document.id), expiresAt: expiresAt(now) });
});

export const completeUpload = withCaller(({ path }, { documentId }, caller) => {
    const store = freightStore();
    const document = store.documents.get(documentId);
    const load = document?.scanStatus === "awaitingUpload" && document.uploadedByName === caller.user.name ? visibleLoad(caller, document.loadId, "uploadDocument") : null;
    if (!document || !load) return fail(HTTP_STATUS.notFound, DOCUMENT_MESSAGES.missing, path);

    const stored = store.blobs.get(documentId);
    if (!stored) return fail(HTTP_STATUS.conflict, DOCUMENT_MESSAGES.notUploaded, path);
    if (stored.length !== document.sizeBytes || !SIGNATURES[document.contentType].every((byte, index) => stored[index] === byte)) {
        document.scanStatus = "rejected";
        return fail(HTTP_STATUS.unprocessable, DOCUMENT_MESSAGES.mismatch, path);
    }

    document.scanStatus = "pending";
    store.scans.set(documentId, new Date().getTime() + MOCK_FREIGHT.scanSeconds * TIME_MS.second);
    recordEvent(load.id, caller, { type: "documentUploaded", category: "document", documentId: document.id });
    return ok(HTTP_STATUS.ok, documentDtoSchema.parse(document));
});

export const documentLink = (found: DocumentDto | null, path: string) => {
    const now = new Date().getTime();
    if (found) settle(found, now);
    const document = found;
    if (!document) return fail(HTTP_STATUS.notFound, DOCUMENT_MESSAGES.missing, path);
    if (document.scanStatus !== "clean") return fail(HTTP_STATUS.conflict, DOCUMENT_MESSAGES.notReady, path);
    return ok(HTTP_STATUS.ok, { url: storageUrl(document.id), expiresAt: expiresAt(now) });
};

export const documentPreview = (found: DocumentDto | null, path: string) => {
    const now = new Date().getTime();
    if (found) settle(found, now);
    const document = found;
    if (!document) return fail(HTTP_STATUS.notFound, DOCUMENT_MESSAGES.missing, path);
    if (document.scanStatus !== "clean") return fail(HTTP_STATUS.conflict, DOCUMENT_MESSAGES.notReady, path);
    return ok(HTTP_STATUS.ok, { url: `${storageUrl(document.id)}?${PREVIEW_QUERY}`, expiresAt: expiresAt(now), contentType: document.contentType, previewable: true });
};

const findDocument = (caller: MockCaller, documentId: string) => {
    const found = freightStore().documents.get(documentId);
    if (found) return visibleLoad(caller, found.loadId) ? found : null;
    const company = companyStore().documents.get(documentId);
    const own = company && company.organisation === caller.organisation && !caller.staff && hasAnyRole(caller.user.roles, VAULT_ROLES);
    const reviewing = company && caller.staff && hasAnyRole(caller.user.roles, COMPLIANCE_ROLES) && MOCK_ORGANISATIONS[company.organisation]?.side === "carrier";
    const opens = company && (own || reviewing) && canOpenCompany(caller, company.type);
    return opens ? settleCompany(company, new Date().getTime()) : null;
};

export const previewDocument = withCaller(({ path }, { documentId }, caller) => documentPreview(findDocument(caller, documentId), path));

export const downloadDocument = withCaller(({ path }, { documentId }, caller) => documentLink(findDocument(caller, documentId), path));

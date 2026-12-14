import { HTTP_STATUS } from "@/lib/constants";
import type { OrgDocumentDto } from "@/lib/contract/schemas";
import { can } from "@/lib/auth/capabilities";
import { MOCK_DOCUMENT_MESSAGES } from "@/lib/data/mocks/documents";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { DOCUMENTS } from "@/lib/documents/constants";
import { companyDocumentsOf, orgDocumentOf } from "@/lib/mocks/company-document-store";
import { vaultOrganisation } from "@/lib/mocks/company-documents";
import { settled } from "@/lib/mocks/documents";
import { FREIGHT_MESSAGES, sees, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { queueExport } from "@/lib/mocks/load-exports";
import type { MockDocument, MockLoad } from "@/lib/types";
import { bulkDownloadSchema, documentVaultQuerySchema } from "@/lib/validations/documents";
import { queryOf } from "@/lib/validations/freight";

const PRICED: readonly OrgDocumentDto["type"][] = ["rateConfirmation", "invoice"];

const partyOf = (caller: MockCaller, load: MockLoad) => {
    const key = caller.side === "shipper" ? load.carrier : load.shipper;
    return key && MOCK_ORGANISATIONS[key] ? { id: key, name: MOCK_ORGANISATIONS[key].name } : null;
};

const opensPriced = (caller: MockCaller, type: OrgDocumentDto["type"]) => {
    if (!PRICED.includes(type)) return true;
    if (caller.side === "shipper") return can(caller.user.roles, "viewShipperPrice");
    return type === "rateConfirmation" && can(caller.user.roles, "viewCarrierPay");
};

const newestKey = (document: MockDocument) => `${document.loadId}:${document.type}`;

const loadDocumentsOf = (caller: MockCaller, now: number): OrgDocumentDto[] => {
    const { loads, documents } = freightStore();
    const visible = sees(caller);
    const rows = [...documents.values()].filter((document) => document.scanStatus !== "awaitingUpload").flatMap((document) => {
        const load = loads.get(document.loadId);
        return load && visible(load) ? [{ document: settled(document, now), load }] : [];
    });
    const newest = new Map<string, number>();
    rows.forEach(({ document }) => newest.set(newestKey(document), Math.max(newest.get(newestKey(document)) ?? 0, document.version)));
    return rows.map(({ document, load }) => ({
        id: document.id,
        type: document.type,
        fileName: document.fileName,
        contentType: document.contentType,
        sizeBytes: document.sizeBytes,
        scanStatus: document.scanStatus,
        version: document.version,
        uploadedByName: document.uploadedByName,
        createdAt: document.createdAt,
        loadId: load.id,
        party: partyOf(caller, load),
        classification: PRICED.includes(document.type) ? "confidential" : "public",
        canOpen: opensPriced(caller, document.type),
        expiresAt: null,
        current: newest.get(newestKey(document)) === document.version,
        review: null,
    }));
};

const companyRowsOf = (caller: MockCaller, organisation: string, now: number) => {
    const documents = companyDocumentsOf(organisation, now);
    const currentIds = new Set(
        [...new Set(documents.map((document) => document.type))].flatMap((type) => {
            const accepted = documents.filter((document) => document.type === type && document.review?.status === "accepted").sort((first, second) => second.version - first.version)[0];
            return accepted ? [accepted.id] : [];
        }),
    );
    return documents.map((document) => orgDocumentOf(caller, document, currentIds.has(document.id) ? document.id : null));
};

export const vaultDocumentsOf = (caller: MockCaller, organisation: string, now: number) =>
    [...loadDocumentsOf(caller, now), ...companyRowsOf(caller, organisation, now)].sort((first, second) => second.createdAt.localeCompare(first.createdAt));

export const listOrgDocuments = withCaller(({ path }, _params, caller) => {
    const scope = vaultOrganisation(caller);
    if (!scope) return fail(HTTP_STATUS.forbidden, MOCK_DOCUMENT_MESSAGES.refused, path);
    const query = documentVaultQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { docType, load, from, to, party, cursor, limit = DOCUMENTS.pageSize } = query.data;
    const now = new Date().getTime();
    const all = vaultDocumentsOf(caller, scope.organisation, now);
    const needle = load?.toUpperCase();
    const picked = all.filter(
        (document) =>
            (!docType || document.type === docType) &&
            (!needle || (document.loadId?.includes(needle) ?? false)) &&
            (!from || document.createdAt.slice(0, 10) >= from) &&
            (!to || document.createdAt.slice(0, 10) <= to) &&
            (!party || document.party?.id === party),
    );
    const offset = Number(cursor ?? 0) || 0;
    const parties = [...new Map(all.flatMap((document) => (document.party ? [[document.party.id, document.party] as const] : []))).values()];
    return ok(HTTP_STATUS.ok, {
        items: picked.slice(offset, offset + limit),
        total: picked.length,
        nextCursor: offset + limit < picked.length ? String(offset + limit) : null,
        parties: parties.sort((first, second) => first.name.localeCompare(second.name)),
        checkedAt: new Date(now).toISOString(),
    });
});

export const bulkDownload = withCaller(({ path, body }, _params, caller) => {
    const scope = vaultOrganisation(caller);
    if (!scope) return fail(HTTP_STATUS.forbidden, MOCK_DOCUMENT_MESSAGES.refused, path);
    const input = bulkDownloadSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const now = new Date().getTime();
    const vault = new Map(vaultDocumentsOf(caller, scope.organisation, now).map((document) => [document.id, document]));
    const picked = [...new Set(input.data.documentIds)].map((id) => vault.get(id));
    if (picked.some((document) => !document || document.scanStatus !== "clean")) return fail(HTTP_STATUS.notFound, MOCK_DOCUMENT_MESSAGES.missing, path);
    if (picked.some((document) => !document?.canOpen)) return fail(HTTP_STATUS.forbidden, MOCK_DOCUMENT_MESSAGES.restricted, path);
    return queueExport(path, caller, "documents", [...new Set(input.data.documentIds)], now);
});

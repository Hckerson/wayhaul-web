import { nanoid } from "nanoid";
import { TIME_MS } from "@/lib/constants";
import type { CompanyDocumentRequirementDto, OrgDocumentDto } from "@/lib/contract/schemas";
import { MOCK_COMPANY_DOCUMENTS } from "@/lib/data/mocks/documents";
import { hasAnyRole } from "@/lib/auth/roles";
import { COMPANY_DOCUMENTS, COMPANY_TYPES, COMPANY_UPLOAD_ROLES, EXPIRING_TYPES, W9_ROLES } from "@/lib/documents/constants";
import type { MockCaller } from "@/lib/mocks/freight-access";
import type { CompanyDocumentSpec, CompanyDocumentType, MockCompanyDocument, MockCompanyDocumentSeed } from "@/lib/types";

interface CompanyStore {
    documents: Map<string, MockCompanyDocument>;
    blobs: Map<string, Uint8Array<ArrayBuffer>>;
    seeded: Set<string>;
}

const holder = globalThis as typeof globalThis & { haulrCompanyDocuments?: CompanyStore };
const iso = (moment: number) => new Date(moment).toISOString();

const versionsOf = (store: CompanyStore, organisation: string, type: CompanyDocumentType) =>
    [...store.documents.values()].filter((document) => document.organisation === organisation && document.type === type && document.scanStatus !== "awaitingUpload").sort((first, second) => second.version - first.version);

export const addCompanyDocument = (organisation: string, spec: CompanyDocumentSpec, now = new Date().getTime()) => {
    const store = companyStore();
    const document: MockCompanyDocument = {
        id: `cdoc_${nanoid()}`,
        organisation,
        type: spec.type,
        fileName: spec.fileName,
        contentType: spec.contentType,
        sizeBytes: spec.sizeBytes,
        scanStatus: "clean",
        version: versionsOf(store, organisation, spec.type).length + 1,
        uploadedByName: spec.uploadedByName,
        createdAt: iso(now),
        expiresAt: spec.expiresAt ?? null,
        liabilityCents: spec.liabilityCents ?? null,
        cargoCents: spec.cargoCents ?? null,
        review: spec.review ?? { status: "accepted", reason: null, note: null, reviewedAt: iso(now) },
        reviewAt: null,
    };
    store.documents.set(document.id, document);
    return document;
};

const seedOf = (organisation: string, seed: MockCompanyDocumentSeed, now: number) => {
    const createdAt = now - seed.ageDays * TIME_MS.day;
    return addCompanyDocument(
        organisation,
        {
            type: seed.type,
            fileName: seed.fileName,
            contentType: seed.fileName.endsWith(".pdf") ? "application/pdf" : "image/jpeg",
            sizeBytes: 220_000,
            uploadedByName: seed.by,
            expiresAt: seed.expiresInDays === undefined ? null : iso(now + seed.expiresInDays * TIME_MS.day),
            liabilityCents: seed.liabilityCents,
            cargoCents: seed.cargoCents,
            review: { status: seed.review, reason: seed.reason ?? null, note: seed.note ?? null, reviewedAt: seed.review === "pending" ? null : iso(createdAt + TIME_MS.day) },
        },
        createdAt,
    );
};

export const companyStore = (): CompanyStore => {
    const store = (holder.haulrCompanyDocuments ??= { documents: new Map(), blobs: new Map(), seeded: new Set() });
    const now = new Date().getTime();
    Object.entries(MOCK_COMPANY_DOCUMENTS).forEach(([organisation, seeds]) => {
        if (store.seeded.has(organisation)) return;
        store.seeded.add(organisation);
        seeds.forEach((seed) => seedOf(organisation, seed, now));
    });
    return store;
};

const reviewed = (document: MockCompanyDocument, now: number): MockCompanyDocument["review"] => {
    const { minimums } = COMPANY_DOCUMENTS;
    const reviewedAt = iso(now);
    if (document.expiresAt && Date.parse(document.expiresAt) <= now) return { status: "rejected", reason: "expired", note: null, reviewedAt };
    if ((document.liabilityCents ?? minimums.liabilityCents) < minimums.liabilityCents || (document.cargoCents ?? minimums.cargoCents) < minimums.cargoCents) {
        return { status: "rejected", reason: "belowMinimum", note: null, reviewedAt };
    }
    return { status: "accepted", reason: null, note: null, reviewedAt };
};

export const settleCompany = (document: MockCompanyDocument, now: number) => {
    if (document.scanStatus === "pending" && document.reviewAt !== null && document.reviewAt <= now) {
        document.scanStatus = "clean";
        document.review = reviewed(document, now);
        document.reviewAt = null;
    }
    return document;
};

export const latestOf = (organisation: string, type: CompanyDocumentType) => versionsOf(companyStore(), organisation, type)[0] ?? null;

const currentOf = (versions: readonly MockCompanyDocument[]) => versions.find((document) => document.review?.status === "accepted") ?? null;

export const canOpenCompany = (caller: MockCaller, type: OrgDocumentDto["type"]) => type !== "w9" || hasAnyRole(caller.user.roles, W9_ROLES);

export const orgDocumentOf = (caller: MockCaller, document: MockCompanyDocument, currentId: string | null): OrgDocumentDto => ({
    id: document.id,
    type: document.type,
    fileName: document.fileName,
    contentType: document.contentType,
    sizeBytes: document.sizeBytes,
    scanStatus: document.scanStatus,
    version: document.version,
    uploadedByName: document.uploadedByName,
    createdAt: document.createdAt,
    loadId: null,
    party: null,
    classification: document.type === "w9" ? "restricted" : "confidential",
    canOpen: canOpenCompany(caller, document.type),
    expiresAt: document.expiresAt,
    current: document.id === currentId,
    review: document.review,
});

const statusOf = (current: MockCompanyDocument | null, latest: MockCompanyDocument | undefined, daysLeft: number | null): CompanyDocumentRequirementDto["status"] => {
    if (current && daysLeft !== null) return daysLeft < 0 ? "expired" : daysLeft <= COMPANY_DOCUMENTS.reminderDays[0] ? "expiring" : "current";
    if (current) return "current";
    if (latest?.review?.status === "rejected") return "rejected";
    return latest ? "pending" : "missing";
};

export const requirementOf = (caller: MockCaller, organisation: string, type: CompanyDocumentType, now: number): CompanyDocumentRequirementDto => {
    const versions = versionsOf(companyStore(), organisation, type).map((document) => settleCompany(document, now));
    const current = currentOf(versions);
    const expiresAt = current?.expiresAt ?? null;
    const daysLeft = expiresAt === null ? null : Math.ceil((Date.parse(expiresAt) - now) / TIME_MS.day);
    return {
        type,
        required: true,
        status: statusOf(current, versions[0], daysLeft),
        expiresAt,
        daysLeft,
        current: current ? orgDocumentOf(caller, current, current.id) : null,
        history: versions.map((document) => orgDocumentOf(caller, document, current?.id ?? null)),
        minimums: EXPIRING_TYPES.includes(type) ? COMPANY_DOCUMENTS.minimums : null,
        canUpload: hasAnyRole(caller.user.roles, COMPANY_UPLOAD_ROLES) && (caller.side === null ? false : COMPANY_TYPES[caller.side].some((entry) => entry === type)),
    };
};

export const companyDocumentsOf = (organisation: string, now: number) =>
    [...companyStore().documents.values()].filter((document) => document.organisation === organisation && document.scanStatus !== "awaitingUpload").map((document) => settleCompany(document, now));

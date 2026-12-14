import { MOCK_SAMPLE_PDF, MOCK_SAMPLE_TYPE } from "@/lib/data/mocks/freight";
import { MOCK_SAMPLE_IMAGE } from "@/lib/data/mocks/sample-image";
import { companyStore } from "@/lib/mocks/company-document-store";
import { freightStore } from "@/lib/mocks/freight-store";

const sampleOf = (contentType: string) =>
    contentType === MOCK_SAMPLE_TYPE
        ? { contentType: MOCK_SAMPLE_TYPE, bytes: new TextEncoder().encode(MOCK_SAMPLE_PDF) }
        : { contentType: MOCK_SAMPLE_IMAGE.type, bytes: Uint8Array.from(atob(MOCK_SAMPLE_IMAGE.base64), (char) => char.charCodeAt(0)) };

export const storedDocument = (documentId: string) => {
    const freight = freightStore();
    const load = freight.documents.get(documentId);
    if (load) return { document: load, blobs: freight.blobs };
    const company = companyStore();
    const found = company.documents.get(documentId);
    return found ? { document: found, blobs: company.blobs } : null;
};

export const documentFile = (documentId: string) => {
    const found = storedDocument(documentId);
    if (!found) return null;
    const uploaded = found.blobs.get(documentId);
    const file = uploaded ? { contentType: found.document.contentType, bytes: uploaded } : sampleOf(found.document.contentType);
    return { fileName: found.document.fileName, ...file };
};

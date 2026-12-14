import { routes } from "@/lib/contract/routes";
import { companyDocuments, completeCompanyUpload, requestCompanyUpload } from "@/lib/mocks/company-documents";
import { pathOf } from "@/lib/mocks/match-route";
import { bulkDownload, listOrgDocuments } from "@/lib/mocks/org-documents";
import type { MockHandler } from "@/lib/types";

export const DOCUMENT_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.documentsListOrg())}`]: listOrgDocuments,
    [`GET ${routes.documentsCompany()}`]: companyDocuments,
    [`POST ${routes.documentsRequestCompany()}`]: requestCompanyUpload,
    [`POST ${routes.documentsCompleteCompany(":documentId")}`]: completeCompanyUpload,
    [`POST ${routes.documentsBulkDownload()}`]: bulkDownload,
};

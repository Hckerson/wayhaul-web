import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { completeCompanyUpload } from "@/lib/actions/complete-company-upload";
import { requestBulkDownload } from "@/lib/actions/request-bulk-download";
import { requestCompanyUpload } from "@/lib/actions/request-company-upload";
import { local, storage } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { CompanyDocumentsDto, CompanyUploadRequestDto } from "@/lib/contract/schemas";
import { DOCUMENTS } from "@/lib/documents/constants";
import { DOCUMENT_CONTENT_TYPES, DOCUMENT_SCAN_POLL_MS } from "@/lib/loads/constants";
import type { DocumentVaultQuery } from "@/lib/types";
import { ActionError, invalidInput, READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { companyDocumentsEnvelopeSchema, orgDocumentListEnvelopeSchema } from "@/lib/validations/documents";

export interface CompanyUpload {
    file: File;
    request: Omit<CompanyUploadRequestDto, "fileName" | "contentType" | "sizeBytes">;
}

export const orgDocumentKeys = {
    all: ["org-documents"] as const,
    list: (query: DocumentVaultQuery) => ["org-documents", "list", query] as const,
    company: () => ["org-documents", "company"] as const,
};

const reviewing = (data: CompanyDocumentsDto | undefined) => data?.items.some((item) => item.history.some((document) => document.review?.status === "pending")) ?? false;

export const useOrgDocuments = (query: DocumentVaultQuery) =>
    useQuery({
        queryKey: orgDocumentKeys.list(query),
        queryFn: async ({ signal }) => orgDocumentListEnvelopeSchema.parse(await local.get(apiRoutes.documents(query), { signal })).data,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: true,
        refetchInterval: DOCUMENTS.refreshMs,
        ...READ_RETRY,
    });

export const useCompanyDocuments = () =>
    useQuery({
        queryKey: orgDocumentKeys.company(),
        queryFn: async ({ signal }) => companyDocumentsEnvelopeSchema.parse(await local.get(apiRoutes.companyDocuments(), { signal })).data,
        refetchOnWindowFocus: true,
        refetchInterval: ({ state }) => (reviewing(state.data) ? DOCUMENT_SCAN_POLL_MS : DOCUMENTS.refreshMs),
        ...READ_RETRY,
    });

export const useCompanyUpload = () => {
    const client = useQueryClient();
    const [progress, setProgress] = useState(0);
    const mutation = useMutation({
        mutationFn: async ({ file, request }: CompanyUpload) => {
            const contentType = DOCUMENT_CONTENT_TYPES.find((type) => type === file.type);
            if (!contentType) throw new ActionError(invalidInput());
            setProgress(0);
            const ticket = unwrap(await requestCompanyUpload({ ...request, fileName: file.name, contentType, sizeBytes: file.size }));
            await storage.put(ticket.uploadUrl, file, setProgress);
            return unwrap(await completeCompanyUpload(ticket.document.id));
        },
        onSettled: () => void client.invalidateQueries({ queryKey: orgDocumentKeys.all }),
    });
    return { ...mutation, progress };
};

export const useBulkDownload = () => useMutation({ mutationFn: async (documentIds: readonly string[]) => unwrap(await requestBulkDownload({ documentIds: [...documentIds] })) });

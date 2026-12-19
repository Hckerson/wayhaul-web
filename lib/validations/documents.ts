import { z } from "zod";
import {
    bulkDocumentDownloadDtoSchema,
    companyDocumentsDtoSchema,
    companyUploadRequestDtoSchema,
    companyUploadTicketDtoSchema,
    documentPreviewDtoSchema,
    orgDocumentDtoSchema,
    orgDocumentListDtoSchema,
} from "@/lib/contract/schemas";
import { DOCUMENTS, EXPIRING_TYPES } from "@/lib/documents/constants";
import { DOCUMENT_RULES } from "@/lib/loads/constants";
import { enveloped } from "@/lib/validations/freight";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const documentVaultQuerySchema = z.object({
    docType: orgDocumentDtoSchema.shape.type.optional(),
    load: z.string().trim().min(1).max(32).optional(),
    from: day.optional(),
    to: day.optional(),
    party: z.string().trim().min(1).max(64).optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const companyUploadSchema = companyUploadRequestDtoSchema
    .extend({
        fileName: z.string().trim().min(1).max(DOCUMENT_RULES.nameMax),
        sizeBytes: z.number().int().min(1).max(DOCUMENT_RULES.maxBytes),
        expiresOn: day.optional(),
        liabilityCents: z.number().int().min(0).optional(),
        cargoCents: z.number().int().min(0).optional(),
    })
    .refine((input) => !EXPIRING_TYPES.includes(input.type) || (input.expiresOn !== undefined && input.liabilityCents !== undefined && input.cargoCents !== undefined), {
        path: ["expiresOn"],
    });

export const bulkDownloadSchema = bulkDocumentDownloadDtoSchema.extend({ documentIds: z.array(z.string().min(1).max(64)).min(1).max(DOCUMENTS.bulkMax) });

export const orgDocumentListEnvelopeSchema = enveloped(orgDocumentListDtoSchema);
export const companyDocumentsEnvelopeSchema = enveloped(companyDocumentsDtoSchema);
export const companyUploadTicketEnvelopeSchema = enveloped(companyUploadTicketDtoSchema);
export const orgDocumentEnvelopeSchema = enveloped(orgDocumentDtoSchema);
export const documentPreviewEnvelopeSchema = enveloped(documentPreviewDtoSchema);

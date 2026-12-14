"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { orgDocumentEnvelopeSchema } from "@/lib/validations/documents";

export const completeCompanyUpload = withSessionAction(async (_context, documentId: string) =>
    backendMutation(routes.documentsCompleteCompany(pathSegment(documentId)), {}, orgDocumentEnvelopeSchema),
);

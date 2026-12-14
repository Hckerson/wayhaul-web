"use server";
import { routes } from "@/lib/contract/routes";
import type { CompanyUploadRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { companyUploadSchema, companyUploadTicketEnvelopeSchema } from "@/lib/validations/documents";

export const requestCompanyUpload = withSessionAction(async (_context, input: CompanyUploadRequestDto) => {
    const parsed = companyUploadSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.documentsRequestCompany(), parsed.data, companyUploadTicketEnvelopeSchema) : invalidInput();
});

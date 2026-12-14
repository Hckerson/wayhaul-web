"use server";
import { routes } from "@/lib/contract/routes";
import type { BulkDocumentDownloadDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { bulkDownloadSchema } from "@/lib/validations/documents";
import { exportJobEnvelopeSchema } from "@/lib/validations/freight";

export const requestBulkDownload = withSessionAction(async (_context, input: BulkDocumentDownloadDto) => {
    const parsed = bulkDownloadSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.documentsBulkDownload(), parsed.data, exportJobEnvelopeSchema) : invalidInput();
});

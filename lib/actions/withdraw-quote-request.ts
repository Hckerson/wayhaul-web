"use server";
import { routes } from "@/lib/contract/routes";
import type { QuoteRequestVersionDto } from "@/lib/contract/schemas";
import { quoteRequestEnvelopeSchema } from "@/lib/validations/quote-requests";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const withdrawQuoteRequest = withSessionAction(async (_context, draftId: string, requestId: string, input: QuoteRequestVersionDto) => {
    return backendMutation(routes.loadDraftsWithdrawQuoteRequest(pathSegment(draftId), pathSegment(requestId)), { version: input.version }, quoteRequestEnvelopeSchema);
});

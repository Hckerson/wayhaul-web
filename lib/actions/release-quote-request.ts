"use server";
import { routes } from "@/lib/contract/routes";
import type { QuoteRequestVersionDto } from "@/lib/contract/schemas";
import { quoteDeskRequestEnvelopeSchema } from "@/lib/validations/quote-requests";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const releaseQuoteRequest = withSessionAction(async (_context, requestId: string, input: QuoteRequestVersionDto) => {
    return backendMutation(routes.quoteDeskRelease(pathSegment(requestId)), { version: input.version }, quoteDeskRequestEnvelopeSchema);
});

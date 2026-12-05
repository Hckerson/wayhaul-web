"use server";
import { routes } from "@/lib/contract/routes";
import type { CreateQuoteRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { createQuoteRequestSchema, quoteRequestEnvelopeSchema } from "@/lib/validations/quote-requests";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const requestCustomQuote = withSessionAction(async (_context, draftId: string, input: CreateQuoteRequestDto) => {
    const parsed = createQuoteRequestSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.loadDraftsRequestCustomQuote(pathSegment(draftId)), parsed.data, quoteRequestEnvelopeSchema) : invalidInput();
});

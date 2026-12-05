"use server";
import { routes } from "@/lib/contract/routes";
import type { DeclineQuoteRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { declineQuoteSchema, quoteDeskRequestEnvelopeSchema } from "@/lib/validations/quote-requests";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const declineQuoteRequest = withSessionAction(async (_context, requestId: string, input: DeclineQuoteRequestDto) => {
    const parsed = declineQuoteSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.quoteDeskDecline(pathSegment(requestId)), parsed.data, quoteDeskRequestEnvelopeSchema) : invalidInput();
});

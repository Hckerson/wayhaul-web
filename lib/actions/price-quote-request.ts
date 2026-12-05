"use server";
import { routes } from "@/lib/contract/routes";
import type { PriceQuoteRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { priceQuoteSchema, quoteDeskRequestEnvelopeSchema } from "@/lib/validations/quote-requests";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";

export const priceQuoteRequest = withSessionAction(async (_context, requestId: string, input: PriceQuoteRequestDto) => {
    const parsed = priceQuoteSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.quoteDeskPrice(pathSegment(requestId)), parsed.data, quoteDeskRequestEnvelopeSchema) : invalidInput();
});

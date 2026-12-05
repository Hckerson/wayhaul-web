"use server";
import { routes } from "@/lib/contract/routes";
import type { CarrierBidResponseDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { carrierBidResponseSchema, bidResultEnvelopeSchema } from "@/lib/validations/bids";

export const respondToCounter = withSessionAction(async (_context, bidId: string, input: CarrierBidResponseDto) => {
    const parsed = carrierBidResponseSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.bidsCarrierRespond(pathSegment(bidId)), parsed.data, bidResultEnvelopeSchema) : invalidInput();
});

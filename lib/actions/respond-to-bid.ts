"use server";
import { routes } from "@/lib/contract/routes";
import type { BidResponseDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { bidResponseSchema, bidResultEnvelopeSchema } from "@/lib/validations/bids";

export const respondToBid = withSessionAction(async (_context, bidId: string, input: BidResponseDto) => {
    const parsed = bidResponseSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.bidsRespond(pathSegment(bidId)), parsed.data, bidResultEnvelopeSchema) : invalidInput();
});

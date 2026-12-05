"use server";
import { routes } from "@/lib/contract/routes";
import type { CarrierBidDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { carrierBidSchema, bidEnvelopeSchema } from "@/lib/validations/bids";

export const submitBid = withSessionAction(async (_context, loadId: string, input: CarrierBidDto) => {
    const parsed = carrierBidSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.bidsSubmit(pathSegment(loadId)), parsed.data, bidEnvelopeSchema) : invalidInput();
});

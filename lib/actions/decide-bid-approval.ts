"use server";
import { routes } from "@/lib/contract/routes";
import type { BidApprovalDecisionDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { bidApprovalSchema, bidResultEnvelopeSchema } from "@/lib/validations/bids";

export const decideBidApproval = withSessionAction(async (_context, bidId: string, input: BidApprovalDecisionDto) => {
    const parsed = bidApprovalSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.bidsDecideApproval(pathSegment(bidId)), parsed.data, bidResultEnvelopeSchema) : invalidInput();
});

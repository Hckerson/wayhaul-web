"use server";
import { routes } from "@/lib/contract/routes";
import type { RespondToClaimDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { claimEnvelopeSchema, respondToClaimSchema } from "@/lib/validations/claims";

export const respondToClaim = withSessionAction(async (_context, claimId: string, input: RespondToClaimDto) => {
    const parsed = respondToClaimSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.claimsRespond(pathSegment(claimId)), parsed.data, claimEnvelopeSchema) : invalidInput();
});

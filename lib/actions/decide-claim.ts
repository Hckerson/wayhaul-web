"use server";
import { routes } from "@/lib/contract/routes";
import type { DecideClaimDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { claimEnvelopeSchema, decideClaimSchema } from "@/lib/validations/claims";

export const decideClaim = withSessionAction(async (_context, claimId: string, input: DecideClaimDto) => {
    const parsed = decideClaimSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.claimsDecide(pathSegment(claimId)), parsed.data, claimEnvelopeSchema) : invalidInput();
});

"use server";
import { routes } from "@/lib/contract/routes";
import type { CreateClaimDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { claimEnvelopeSchema, createClaimSchema } from "@/lib/validations/claims";

export const createClaim = withSessionAction(async (_context, input: CreateClaimDto) => {
    const parsed = createClaimSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.claimsCreate(), parsed.data, claimEnvelopeSchema) : invalidInput();
});

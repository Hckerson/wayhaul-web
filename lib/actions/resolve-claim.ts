"use server";
import { routes } from "@/lib/contract/routes";
import type { ResolveClaimDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { claimEnvelopeSchema, resolveClaimSchema } from "@/lib/validations/claims";

export const resolveClaim = withSessionAction(async (_context, claimId: string, input: ResolveClaimDto) => {
    const parsed = resolveClaimSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.claimsResolve(pathSegment(claimId)), parsed.data, claimEnvelopeSchema) : invalidInput();
});

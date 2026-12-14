"use server";
import { routes } from "@/lib/contract/routes";
import type { AddClaimEvidenceDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { claimEnvelopeSchema, addClaimEvidenceSchema } from "@/lib/validations/claims";

export const addClaimEvidence = withSessionAction(async (_context, claimId: string, input: AddClaimEvidenceDto) => {
    const parsed = addClaimEvidenceSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.claimsAddEvidence(pathSegment(claimId)), parsed.data, claimEnvelopeSchema) : invalidInput();
});

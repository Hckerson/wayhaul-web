"use server";
import { routes } from "@/lib/contract/routes";
import type { PreferredCarrierAddDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { preferredAddSchema, preferredEnvelopeSchema, preferredRemovedEnvelopeSchema } from "@/lib/validations/tenders";

export const addPreferredCarrier = withSessionAction(async (_context, input: PreferredCarrierAddDto) => {
    const parsed = preferredAddSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.preferredCarriersAdd(), parsed.data, preferredEnvelopeSchema) : invalidInput();
});

export const removePreferredCarrier = withSessionAction(async (_context, carrierId: string) =>
    backendMutation(routes.preferredCarriersRemove(pathSegment(carrierId)), {}, preferredRemovedEnvelopeSchema),
);

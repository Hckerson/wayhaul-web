"use server";
import { routes } from "@/lib/contract/routes";
import type { RetenderDto } from "@/lib/contract/schemas";
import { OPS_ACTOR_ROLES } from "@/lib/ops/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { retenderEnvelopeSchema, retenderSchema } from "@/lib/validations/ops-dashboard";

export const retenderLoads = withSessionAction(async (_context, input: RetenderDto) => {
    const parsed = retenderSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.opsRetender(), parsed.data, retenderEnvelopeSchema) : invalidInput();
}, OPS_ACTOR_ROLES);

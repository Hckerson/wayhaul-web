"use server";
import { routes } from "@/lib/contract/routes";
import type { RemittanceRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { exportJobEnvelopeSchema } from "@/lib/validations/freight";
import { remittanceRequestSchema } from "@/lib/validations/settlements";

export const requestRemittances = withSessionAction(async (_context, input: RemittanceRequestDto) => {
    const parsed = remittanceRequestSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.settlementsRemittances(), parsed.data, exportJobEnvelopeSchema) : invalidInput();
});

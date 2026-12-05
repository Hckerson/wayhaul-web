"use server";
import { routes } from "@/lib/contract/routes";
import type { QuickPayRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { quickPayOutcomeEnvelopeSchema, quickPayRequestSchema } from "@/lib/validations/settlements";

export const requestQuickPay = withSessionAction(async (_context, input: QuickPayRequestDto) => {
    const parsed = quickPayRequestSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.settlementsRequestQuickPay(), parsed.data, quickPayOutcomeEnvelopeSchema) : invalidInput();
});

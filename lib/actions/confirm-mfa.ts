"use server";
import { routes } from "@/lib/contract/routes";
import type { ConfirmMfaDto } from "@/lib/contract/schemas";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { invalidInput } from "@/lib/utils/action-result";
import { withSessionAction } from "@/lib/utils/with-action";
import { backupCodesEnvelopeSchema, confirmMfaSchema } from "@/lib/validations/settings";

export const confirmMfa = withSessionAction(async (_context, input: ConfirmMfaDto) => {
    const parsed = confirmMfaSchema.safeParse(input);
    return parsed.success ? refusalMutation(routes.settingsConfirmMfa(), parsed.data, backupCodesEnvelopeSchema) : invalidInput();
});

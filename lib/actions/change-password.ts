"use server";
import { routes } from "@/lib/contract/routes";
import type { ChangePasswordDto } from "@/lib/contract/schemas";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { invalidInput } from "@/lib/utils/action-result";
import { withSessionAction } from "@/lib/utils/with-action";
import { changePasswordSchema, securityEnvelopeSchema } from "@/lib/validations/settings";

export const changePassword = withSessionAction(async (_context, input: ChangePasswordDto) => {
    const parsed = changePasswordSchema.safeParse(input);
    return parsed.success ? refusalMutation(routes.settingsChangePassword(), parsed.data, securityEnvelopeSchema) : invalidInput();
});

"use server";
import { routes } from "@/lib/contract/routes";
import type { QuietHoursDto } from "@/lib/contract/schemas";
import { settingsMutation } from "@/lib/settings/mutation";
import { invalidInput } from "@/lib/utils/action-result";
import { withSessionAction } from "@/lib/utils/with-action";
import { preferencesEnvelopeSchema, quietHoursSchema } from "@/lib/validations/settings";

export const updateQuietHours = withSessionAction(async (_context, input: QuietHoursDto) => {
    const parsed = quietHoursSchema.safeParse(input);
    return parsed.success ? settingsMutation(routes.settingsUpdateQuietHours(), parsed.data, preferencesEnvelopeSchema, "PUT") : invalidInput();
});

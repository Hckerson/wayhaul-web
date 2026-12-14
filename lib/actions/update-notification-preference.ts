"use server";
import { routes } from "@/lib/contract/routes";
import type { UpdateNotificationPreferenceDto } from "@/lib/contract/schemas";
import { settingsMutation } from "@/lib/settings/mutation";
import { invalidInput } from "@/lib/utils/action-result";
import { withSessionAction } from "@/lib/utils/with-action";
import { preferencesEnvelopeSchema, updatePreferenceSchema } from "@/lib/validations/settings";

export const updateNotificationPreference = withSessionAction(async (_context, input: UpdateNotificationPreferenceDto) => {
    const parsed = updatePreferenceSchema.safeParse(input);
    return parsed.success ? settingsMutation(routes.settingsUpdateNotificationPreference(), parsed.data, preferencesEnvelopeSchema, "PATCH") : invalidInput();
});

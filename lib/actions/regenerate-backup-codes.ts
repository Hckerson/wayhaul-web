"use server";
import { routes } from "@/lib/contract/routes";
import { settingsMutation } from "@/lib/settings/mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { backupCodesEnvelopeSchema } from "@/lib/validations/settings";

export const regenerateBackupCodes = withSessionAction(async () => settingsMutation(routes.settingsRegenerateBackupCodes(), undefined, backupCodesEnvelopeSchema));

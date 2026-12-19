"use server";
import { routes } from "@/lib/contract/routes";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { backupCodesEnvelopeSchema } from "@/lib/validations/settings";

export const regenerateBackupCodes = withSessionAction(async () => refusalMutation(routes.settingsRegenerateBackupCodes(), undefined, backupCodesEnvelopeSchema));

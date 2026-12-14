"use server";
import { routes } from "@/lib/contract/routes";
import { settingsMutation } from "@/lib/settings/mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { securityEnvelopeSchema } from "@/lib/validations/settings";

export const removeMfa = withSessionAction(async () => settingsMutation(routes.settingsRemoveMfa(), undefined, securityEnvelopeSchema));

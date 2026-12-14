"use server";
import { routes } from "@/lib/contract/routes";
import { settingsMutation } from "@/lib/settings/mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { sessionsEnvelopeSchema } from "@/lib/validations/settings";

export const revokeOtherSessions = withSessionAction(async () => settingsMutation(routes.settingsRevokeOtherSessions(), undefined, sessionsEnvelopeSchema));

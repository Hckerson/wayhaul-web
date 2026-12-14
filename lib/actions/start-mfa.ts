"use server";
import { routes } from "@/lib/contract/routes";
import { settingsMutation } from "@/lib/settings/mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { enrolmentEnvelopeSchema } from "@/lib/validations/settings";

export const startMfa = withSessionAction(async () => settingsMutation(routes.settingsStartMfa(), undefined, enrolmentEnvelopeSchema));

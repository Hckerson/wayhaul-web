"use server";
import { routes } from "@/lib/contract/routes";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { securityEnvelopeSchema } from "@/lib/validations/settings";

export const removeMfa = withSessionAction(async () => refusalMutation(routes.settingsRemoveMfa(), undefined, securityEnvelopeSchema));

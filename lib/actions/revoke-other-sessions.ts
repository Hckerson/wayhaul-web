"use server";
import { routes } from "@/lib/contract/routes";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { sessionsEnvelopeSchema } from "@/lib/validations/settings";

export const revokeOtherSessions = withSessionAction(async () => refusalMutation(routes.settingsRevokeOtherSessions(), undefined, sessionsEnvelopeSchema));

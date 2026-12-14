"use server";
import { routes } from "@/lib/contract/routes";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { settingsMutation } from "@/lib/settings/mutation";
import { invalidInput } from "@/lib/utils/action-result";
import { withSessionAction } from "@/lib/utils/with-action";
import { sessionsEnvelopeSchema } from "@/lib/validations/settings";

export const revokeSession = withSessionAction(async (_context, sessionId: string) =>
    sessionId ? settingsMutation(routes.settingsRevokeSession(pathSegment(sessionId)), undefined, sessionsEnvelopeSchema) : invalidInput(),
);

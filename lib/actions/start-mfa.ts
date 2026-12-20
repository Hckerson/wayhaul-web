"use server";
import { routes } from "@/lib/contract/routes";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { enrolmentEnvelopeSchema } from "@/lib/validations/settings";

export const startMfa = withSessionAction(async () => refusalMutation(routes.settingsStartMfa(), undefined, enrolmentEnvelopeSchema));

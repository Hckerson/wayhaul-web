"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { exceptionEnvelopeSchema } from "@/lib/validations/exceptions";

export const claimNextException = withSessionAction(async () => backendMutation(routes.exceptionsClaimNext(), {}, exceptionEnvelopeSchema));

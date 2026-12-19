"use server";
import { routes } from "@/lib/contract/routes";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { ticketEnvelopeSchema } from "@/lib/validations/support-console";

export const claimNextTicket = withSessionAction(async () => refusalMutation(routes.supportClaimNext(), {}, ticketEnvelopeSchema), SUPPORT_ROLES);

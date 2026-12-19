"use server";
import { routes } from "@/lib/contract/routes";
import type { HandOffTicketDto } from "@/lib/contract/schemas";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { handOffTicketSchema, ticketEnvelopeSchema, ticketReferenceSchema } from "@/lib/validations/support-console";

export const handOffTicket = withSessionAction(async (_context, reference: string, input: HandOffTicketDto) => {
    const ref = ticketReferenceSchema.safeParse(reference);
    const body = handOffTicketSchema.safeParse(input);
    return ref.success && body.success ? refusalMutation(routes.supportHandOff(pathSegment(ref.data)), body.data, ticketEnvelopeSchema) : invalidInput();
}, SUPPORT_ROLES);

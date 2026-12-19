"use server";
import { routes } from "@/lib/contract/routes";
import type { TicketStatusChangeDto } from "@/lib/contract/schemas";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { ticketEnvelopeSchema, ticketReferenceSchema, ticketStatusChangeSchema } from "@/lib/validations/support-console";

export const setTicketStatus = withSessionAction(async (_context, reference: string, input: TicketStatusChangeDto) => {
    const ref = ticketReferenceSchema.safeParse(reference);
    const body = ticketStatusChangeSchema.safeParse(input);
    return ref.success && body.success ? refusalMutation(routes.supportSetStatus(pathSegment(ref.data)), body.data, ticketEnvelopeSchema) : invalidInput();
}, SUPPORT_ROLES);

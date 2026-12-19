"use server";
import { routes } from "@/lib/contract/routes";
import type { TicketNoteDto } from "@/lib/contract/schemas";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { ticketNoteEnvelopeSchema, ticketNoteSchema, ticketReferenceSchema } from "@/lib/validations/support-console";

export const addTicketNote = withSessionAction(async (_context, reference: string, input: TicketNoteDto) => {
    const ref = ticketReferenceSchema.safeParse(reference);
    const body = ticketNoteSchema.safeParse(input);
    return ref.success && body.success ? refusalMutation(routes.supportAddNote(pathSegment(ref.data)), body.data, ticketNoteEnvelopeSchema) : invalidInput();
}, SUPPORT_ROLES);

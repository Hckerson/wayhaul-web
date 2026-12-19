import { z } from "zod";
import {
    endViewAsDtoSchema,
    handOffTicketDtoSchema,
    messageDtoSchema,
    requesterContextDtoSchema,
    requesterLookupDtoSchema,
    startViewAsDtoSchema,
    ticketDtoSchema,
    ticketNoteDtoSchema,
    ticketQueuePageDtoSchema,
    ticketStatusChangeDtoSchema,
    ticketVersionDtoSchema,
    viewAsEndDtoSchema,
    viewAsSessionDtoSchema,
    viewAsStateDtoSchema,
} from "@/lib/contract/schemas";
import { TICKET_STATUSES } from "@/lib/enums/ticket-status";
import { TICKET_URGENCIES } from "@/lib/enums/ticket-urgency";
import { SUPPORT_CONSOLE } from "@/lib/support/constants";
import { enveloped } from "@/lib/validations/freight";

const version = z.number().int().min(1);
const reason = z.string().trim().min(1, "missing").max(SUPPORT_CONSOLE.reasonMax, "long");

export const supportQueueQuerySchema = z.object({
    status: z.enum(TICKET_STATUSES).optional(),
    urgency: z.enum(TICKET_URGENCIES).optional(),
    cursor: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(SUPPORT_CONSOLE.pageMax).optional(),
});

export const ticketReferenceSchema = z.string().trim().min(1).max(32);
export const ticketVersionSchema = ticketVersionDtoSchema.extend({ version });
export const handOffTicketSchema = handOffTicketDtoSchema.extend({ version, reason });
export const ticketStatusChangeSchema = ticketStatusChangeDtoSchema.extend({ version });
export const ticketNoteSchema = ticketNoteDtoSchema.extend({ clientId: z.string().min(8).max(64), body: z.string().trim().min(1, "missing").max(SUPPORT_CONSOLE.noteMax, "long") });
export const requesterLookupSchema = requesterLookupDtoSchema.extend({ query: z.string().trim().min(2, "missing").max(SUPPORT_CONSOLE.lookupMax) });
export const startViewAsSchema = startViewAsDtoSchema.extend({ memberId: z.string().min(1), reason });
export const endViewAsSchema = endViewAsDtoSchema;

export const ticketQueueEnvelopeSchema = enveloped(ticketQueuePageDtoSchema);
export const ticketEnvelopeSchema = enveloped(ticketDtoSchema);
export const requesterContextEnvelopeSchema = enveloped(requesterContextDtoSchema);
export const ticketNoteEnvelopeSchema = enveloped(messageDtoSchema);
export const viewAsSessionEnvelopeSchema = enveloped(viewAsSessionDtoSchema);
export const viewAsStateEnvelopeSchema = enveloped(viewAsStateDtoSchema);
export const viewAsEndEnvelopeSchema = enveloped(viewAsEndDtoSchema);

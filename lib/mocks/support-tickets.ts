import { nanoid } from "nanoid";
import { HTTP_STATUS } from "@/lib/constants";
import { MOCK_SUPPORT_MESSAGES as messages } from "@/lib/data/mocks/support";
import { fail, ok } from "@/lib/mocks/http";
import { ensureThread, messagingStore } from "@/lib/mocks/messaging-store";
import { toMessage } from "@/lib/mocks/messaging-views";
import { touch } from "@/lib/mocks/support-store";
import { forTicket, heldBy, staleTicket, ticketDtoOf } from "@/lib/mocks/support-views";
import type { MockMessage } from "@/lib/types";
import { handOffTicketSchema, ticketNoteSchema, ticketStatusChangeSchema, ticketVersionSchema } from "@/lib/validations/support-console";

export const findTicket = forTicket((_request, ticket, caller) => ok(HTTP_STATUS.ok, ticketDtoOf(ticket, caller)));

export const claimTicket = forTicket(({ path, body }, ticket, caller) => {
    const input = ticketVersionSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    if (ticket.assignee && ticket.assignee.id !== caller.user.id) return heldBy(ticket, path);
    if (input.data.version !== ticket.version) return staleTicket(path);
    if (!ticket.assignee) touch(ticket, { assignee: { id: caller.user.id, name: caller.user.name } });
    return ok(HTTP_STATUS.ok, ticketDtoOf(ticket, caller));
});

export const releaseTicket = forTicket(({ path, body }, ticket, caller) => {
    const input = ticketVersionSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    if (ticket.assignee && ticket.assignee.id !== caller.user.id) return heldBy(ticket, path);
    if (input.data.version !== ticket.version) return staleTicket(path);
    touch(ticket, { assignee: null });
    return ok(HTTP_STATUS.ok, ticketDtoOf(ticket, caller));
});

export const handOffTicket = forTicket(({ path, body }, ticket, caller) => {
    const input = handOffTicketSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.reason, path);
    if (ticket.assignee && ticket.assignee.id !== caller.user.id) return heldBy(ticket, path);
    if (input.data.version !== ticket.version) return staleTicket(path);
    const { team, reason } = input.data;
    touch(ticket, { status: "escalated", handoff: { team, reason, by: caller.user.name, at: new Date().toISOString() } });
    return ok(HTTP_STATUS.ok, ticketDtoOf(ticket, caller));
});

export const setTicketStatus = forTicket(({ path, body }, ticket, caller) => {
    const input = ticketStatusChangeSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    if (ticket.assignee && ticket.assignee.id !== caller.user.id) return heldBy(ticket, path);
    if (input.data.version !== ticket.version) return staleTicket(path);
    touch(ticket, { status: input.data.status, handoff: input.data.status === "open" ? null : ticket.handoff });
    return ok(HTTP_STATUS.ok, ticketDtoOf(ticket, caller));
});

export const addTicketNote = forTicket(({ path, body }, ticket, caller) => {
    const input = ticketNoteSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.empty, path);
    const thread = ensureThread("ticket", ticket.reference);
    const store = messagingStore();
    const now = new Date().getTime();
    const repeated = [...store.messages.values()].find((message) => message.threadId === thread.id && message.clientId === input.data.clientId);
    const note: MockMessage = repeated ?? { id: `msg_${nanoid()}`, clientId: input.data.clientId, threadId: thread.id, authorId: caller.user.id, body: input.data.body, attachmentIds: [], sentAt: now, internal: true };
    store.messages.set(note.id, note);
    return ok(HTTP_STATUS.created, toMessage(note, caller, thread, now));
});

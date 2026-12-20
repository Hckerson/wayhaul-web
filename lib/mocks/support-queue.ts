import { HTTP_STATUS } from "@/lib/constants";
import { MOCK_SUPPORT_MESSAGES as messages } from "@/lib/data/mocks/support";
import { fail, ok } from "@/lib/mocks/http";
import { respondBy, supportTickets, touch } from "@/lib/mocks/support-store";
import { forSupport, isActive, queueItemOf, ticketDtoOf } from "@/lib/mocks/support-views";
import { SUPPORT_CONSOLE } from "@/lib/support/constants";
import type { MockTicket } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";
import { supportQueueQuerySchema } from "@/lib/validations/support-console";

const priority = (ticket: MockTicket) => [ticket.firstResponseAt === null ? 0 : 1, Date.parse(respondBy(ticket))] as const;

const byPriority = (first: MockTicket, second: MockTicket) => {
    const [answeredA, dueA] = priority(first);
    const [answeredB, dueB] = priority(second);
    return answeredA - answeredB || dueA - dueB;
};

export const activeQueue = () => [...supportTickets().values()].filter(isActive).sort(byPriority);

export const ticketQueue = forSupport(({ path }, _params, caller) => {
    const query = supportQueueQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    const { status, urgency, cursor, limit = SUPPORT_CONSOLE.pageSize } = query.data;
    const pool = status ? [...supportTickets().values()].sort(byPriority) : activeQueue();
    const shown = pool.filter((ticket) => (!status || ticket.status === status) && (!urgency || ticket.urgency === urgency));
    const start = Number(cursor ?? 0);
    return ok(HTTP_STATUS.ok, {
        items: shown.slice(start, start + limit).map((ticket) => queueItemOf(ticket, caller)),
        nextCursor: start + limit < shown.length ? String(start + limit) : null,
        total: shown.length,
        checkedAt: new Date().toISOString(),
    });
});

export const claimNextTicket = forSupport(({ path }, _params, caller) => {
    const next = activeQueue().find((ticket) => ticket.assignee === null && ticket.status === "open");
    if (!next) return fail(HTTP_STATUS.notFound, messages.queueClear, path);
    touch(next, { assignee: { id: caller.user.id, name: caller.user.name } });
    return ok(HTTP_STATUS.ok, ticketDtoOf(next, caller));
});

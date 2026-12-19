import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { TicketDto, TicketQueueItemDto } from "@/lib/contract/schemas";
import { MOCK_SUPPORT_MESSAGES as messages } from "@/lib/data/mocks/support";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail } from "@/lib/mocks/http";
import { ensureThread } from "@/lib/mocks/messaging-store";
import { organisationOfUser, requesterOf, respondBy, ticketOf } from "@/lib/mocks/support-store";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import type { MockHandler, MockParams, MockRequest, MockResponse, MockTicket } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

type SupportHandler = (request: MockRequest, params: MockParams, caller: MockCaller) => MockResponse | Promise<MockResponse>;
type TicketHandler = (request: MockRequest, ticket: MockTicket, caller: MockCaller) => MockResponse | Promise<MockResponse>;

export const isSupport = (caller: MockCaller) => !caller.viewAs && hasAnyRole(caller.user.roles, SUPPORT_ROLES);

export const forSupport = (handler: SupportHandler): MockHandler =>
    withCaller((request, params, caller) => (isSupport(caller) ? handler(request, params, caller) : fail(HTTP_STATUS.forbidden, messages.forbidden, request.path)));

export const forTicket = (handler: TicketHandler): MockHandler =>
    forSupport((request, { reference }, caller) => {
        const ticket = ticketOf(reference);
        return ticket ? handler(request, ticket, caller) : fail(HTTP_STATUS.notFound, messages.missing, request.path);
    });

export const isActive = ({ status }: MockTicket) => status !== "resolved";

export const queueItemOf = (ticket: MockTicket, caller: MockCaller): TicketQueueItemDto => {
    const user = requesterOf(ticket);
    const organisation = user ? organisationOfUser(user) : null;
    return {
        reference: ticket.reference,
        subject: ticket.subject,
        category: ticket.category,
        urgency: ticket.urgency,
        status: ticket.status,
        requester: { name: user?.name ?? null, email: user?.email ?? ticket.owner, organisation: organisation ? (MOCK_ORGANISATIONS[organisation]?.name ?? null) : null, matched: user !== null },
        createdAt: ticket.createdAt,
        respondBy: respondBy(ticket),
        firstResponseAt: ticket.firstResponseAt,
        assignee: ticket.assignee,
        mine: ticket.assignee?.id === caller.user.id,
        version: ticket.version,
    };
};

export const ticketDtoOf = (ticket: MockTicket, caller: MockCaller): TicketDto => ({
    ...queueItemOf(ticket, caller),
    description: ticket.description,
    load: ticket.load,
    threadId: ensureThread("ticket", ticket.reference).id,
    writeConsent: ticket.writeConsent,
    handoff: ticket.handoff,
    canClaim: isActive(ticket) && ticket.assignee === null,
});

export const heldBy = (ticket: MockTicket, path: string) =>
    fail(HTTP_STATUS.conflict, fillTemplate(messages.held, { name: ticket.assignee?.name ?? "" }), path);

export const staleTicket = (path: string) => fail(HTTP_STATUS.preconditionFailed, messages.stale, path);

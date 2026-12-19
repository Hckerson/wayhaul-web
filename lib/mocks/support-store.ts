import { addBusinessDays } from "date-fns";
import { TIME_MS } from "@/lib/constants";
import { recordCallerAudit } from "@/lib/mocks/audit-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { mockStore } from "@/lib/mocks/store";
import { RESPONSE_TARGETS } from "@/lib/support/constants";
import type { MockTicket, MockUser } from "@/lib/types";

const LEGACY: Omit<MockTicket, "reference" | "key" | "owner" | "subject" | "category" | "urgency" | "status" | "updated" | "createdAt"> = {
    description: "",
    load: null,
    firstResponseAt: null,
    assignee: null,
    writeConsent: false,
    handoff: null,
    linkedUser: null,
    version: 1,
};

export const supportTickets = () => {
    const { tickets } = mockStore();
    tickets.forEach((ticket, reference) => {
        if (!ticket.createdAt) tickets.set(reference, { ...LEGACY, ...ticket, createdAt: ticket.updated });
    });
    return tickets;
};

export const ticketOf = (reference: string) => supportTickets().get(reference) ?? null;

export const requesterOf = (ticket: MockTicket): MockUser | null =>
    [...mockStore().users.values()].find((user) => (ticket.linkedUser ? user.id === ticket.linkedUser : user.email.toLowerCase() === ticket.owner)) ?? null;

export const organisationOfUser = (user: MockUser) => mockStore().memberships.get(user.email) ?? null;

export const respondBy = ({ createdAt, urgency }: Pick<MockTicket, "createdAt" | "urgency">) => {
    const target = RESPONSE_TARGETS[urgency];
    const created = Date.parse(createdAt);
    return new Date("minutes" in target ? created + target.minutes * TIME_MS.minute : addBusinessDays(created, target.businessDays).getTime()).toISOString();
};

export const touch = (ticket: MockTicket, changes: Partial<MockTicket>) => Object.assign(ticket, changes, { version: ticket.version + 1, updated: new Date().toISOString() });

export const ticketTarget = (ticket: MockTicket) => ({ type: "ticket", id: ticket.reference, label: ticket.subject });

export const ticketReplied = (reference: string, caller: MockCaller) => {
    const ticket = ticketOf(reference);
    if (!ticket) return;
    touch(ticket, { firstResponseAt: ticket.firstResponseAt ?? new Date().toISOString(), status: ticket.status === "open" ? "waiting" : ticket.status });
    recordCallerAudit(caller, { action: "ticket.replied", target: ticketTarget(ticket), reason: null, changes: [] });
};

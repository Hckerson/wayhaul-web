import { HTTP_STATUS } from "@/lib/constants";
import type { RequesterContextDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_SUPPORT_MESSAGES as messages } from "@/lib/data/mocks/support";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { readFlags } from "@/lib/flags";
import { complianceSuspended } from "@/lib/mocks/compliance-affected";
import { exceptionStore } from "@/lib/mocks/exception-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { standingOf } from "@/lib/mocks/standing";
import { mockStore } from "@/lib/mocks/store";
import { orgAudit } from "@/lib/mocks/support-audit";
import { organisationOfUser, requesterOf, supportTickets, ticketTarget, touch } from "@/lib/mocks/support-store";
import { forTicket, isActive } from "@/lib/mocks/support-views";
import { SUPPORT_CONSOLE } from "@/lib/support/constants";
import type { MockLoad, MockTicket, MockUser } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { requesterLookupSchema } from "@/lib/validations/support-console";

const cityOf = (load: MockLoad, index: number) => MOCK_FACILITIES[load.stops.at(index)?.facility ?? ""]?.city ?? "";

const membersOf = (organisation: string) => [...mockStore().users.values()].filter((user) => organisationOfUser(user) === organisation);

const viewAsOf = (ticket: MockTicket, caller: MockCaller, matched: boolean): RequesterContextDto["viewAs"] => {
    const reason = !readFlags().viewAs ? "switchedOff" : !matched ? "unmatched" : !isActive(ticket) ? "resolved" : ticket.assignee?.id !== caller.user.id ? "notHolder" : null;
    return { allowed: reason === null, reason, writeConsent: ticket.writeConsent };
};

export const contextOf = (ticket: MockTicket, caller: MockCaller): RequesterContextDto => {
    const user = requesterOf(ticket);
    const organisation = user ? organisationOfUser(user) : null;
    const loads = organisation ? [...freightStore().loads.values()].filter((load) => load.shipper === organisation || load.carrier === organisation) : [];
    const loadIds = new Set(loads.map((load) => load.id));
    const now = new Date().getTime();
    return {
        matched: user !== null,
        user: user ? { id: user.id, name: user.name, email: user.email, roles: [...user.roles] } : null,
        organisation: organisation ? { id: organisation, name: MOCK_ORGANISATIONS[organisation]?.name ?? organisation, side: MOCK_ORGANISATIONS[organisation]?.side ?? "shipper", onboarded: !standingOf(organisation).some(({ type }) => type === "onboardingIncomplete") } : null,
        standing: organisation ? standingOf(organisation) : [],
        suspended: organisation ? complianceSuspended(organisation) : false,
        loads: [...loads]
            .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
            .slice(0, SUPPORT_CONSOLE.recentLoads)
            .map((load) => ({ id: load.id, status: load.status, origin: cityOf(load, 0), destination: cityOf(load, -1), updatedAt: load.updatedAt })),
        exceptions: [...exceptionStore(now).values()].filter((record) => record.status === "open" && loadIds.has(record.loadId)).map(({ id, type, severity, loadId }) => ({ id, type, severity, loadId })),
        tickets: [...supportTickets().values()].filter((other) => other.owner === ticket.owner && other.reference !== ticket.reference).map(({ reference, subject, status, updated }) => ({ reference, subject, status, updated })),
        members: organisation ? membersOf(organisation).map(({ id, name, roles }) => ({ id, name, roles: [...roles] })) : [],
        viewAs: viewAsOf(ticket, caller, user !== null),
    };
};

export const requesterContext = forTicket((_request, ticket, caller) => {
    const context = contextOf(ticket, caller);
    if (context.organisation) orgAudit(caller, context.organisation.id, { action: "requester_context.viewed", target: ticketTarget(ticket), reason: null, changes: [] });
    return ok(HTTP_STATUS.ok, context);
});

const matchOf = (query: string): MockUser | null => {
    if (query.includes("@")) return mockStore().users.get(query.toLowerCase()) ?? null;
    const load = freightStore().loads.get(query.toUpperCase());
    const members = load ? membersOf(load.shipper) : [];
    return members.find((user) => user.roles.some((role) => role.endsWith(".admin"))) ?? members[0] ?? null;
};

export const linkRequester = forTicket(({ path, body }, ticket, caller) => {
    const input = requesterLookupSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    if (requesterOf(ticket)) return fail(HTTP_STATUS.conflict, messages.matched, path);
    const match = matchOf(input.data.query);
    if (!match) return fail(HTTP_STATUS.notFound, fillTemplate(messages.noMatch, { query: input.data.query }), path);
    touch(ticket, { linkedUser: match.id });
    return ok(HTTP_STATUS.ok, contextOf(ticket, caller));
});

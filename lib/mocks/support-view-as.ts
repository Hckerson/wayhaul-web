import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_SUPPORT_MESSAGES as messages } from "@/lib/data/mocks/support";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { withReason } from "@/lib/mocks/profile-views";
import { nowSeconds, signViewAsToken } from "@/lib/mocks/session-token";
import { mockStore } from "@/lib/mocks/store";
import { orgAudit } from "@/lib/mocks/support-audit";
import { contextOf } from "@/lib/mocks/support-requester";
import { organisationOfUser, ticketOf, ticketTarget } from "@/lib/mocks/support-store";
import { forTicket } from "@/lib/mocks/support-views";
import { VIEW_AS, VIEW_AS_REASONS } from "@/lib/support/constants";
import type { MockViewAsClaims } from "@/lib/types";
import { endViewAsSchema, startViewAsSchema } from "@/lib/validations/support-console";

const SECONDS_PER_MINUTE = 60;
const holder = globalThis as typeof globalThis & { haulrViewAsStarts?: Map<string, number> };
const starts = () => (holder.haulrViewAsStarts ??= new Map());
const sessionKey = ({ act, vas }: MockViewAsClaims) => `${act.sub}:${vas.ticket}:${vas.member}`;
const iso = (seconds: number) => new Date(seconds * TIME_MS.second).toISOString();
const party = (id: string, name: string) => ({ id, name });

const FORBIDDEN_REASONS = { switchedOff: messages.switchedOff, unmatched: messages.unmatched, notHolder: messages.notHolder } as const;

export const startViewAs = forTicket(async ({ path, body }, ticket, caller) => {
    const input = startViewAsSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.reason, path);
    const context = contextOf(ticket, caller);
    const refusal = context.viewAs.reason;
    if (refusal === "resolved") return fail(HTTP_STATUS.conflict, messages.resolved, path);
    if (refusal) return withReason(fail(HTTP_STATUS.forbidden, FORBIDDEN_REASONS[refusal], path), refusal);
    const member = [...mockStore().users.values()].find((user) => user.id === input.data.memberId);
    const organisation = context.organisation;
    if (!member || !organisation || organisationOfUser(member) !== organisation.id) return fail(HTTP_STATUS.notFound, messages.memberMissing, path);
    const mode = ticket.writeConsent ? "write" : "read";
    const claims: MockViewAsClaims = {
        act: { sub: caller.user.id, name: caller.user.name },
        vas: { ticket: ticket.reference, mode, member: member.name, organisation: organisation.name },
        exp: nowSeconds() + VIEW_AS.minutes * SECONDS_PER_MINUTE,
    };
    starts().set(sessionKey(claims), nowSeconds());
    orgAudit(caller, organisation.id, {
        action: "view_as.started",
        target: ticketTarget(ticket),
        reason: input.data.reason,
        changes: [
            { field: "member", before: null, after: member.name },
            { field: "mode", before: null, after: mode },
        ],
    });
    return ok(HTTP_STATUS.ok, {
        accessToken: await signViewAsToken(member, claims),
        ticket: ticket.reference,
        mode,
        member: party(member.id, member.name),
        organisation: party(organisation.id, organisation.name),
        startedAt: new Date().toISOString(),
        expiresAt: iso(claims.exp),
    });
});

export const viewAsState = withCaller(({ path }, _params, caller) => {
    const claims = caller.viewAs;
    if (!claims) return fail(HTTP_STATUS.unauthorized, messages.notViewing, path);
    const ticket = ticketOf(claims.vas.ticket);
    if (!ticket || ticket.status === "resolved") return withReason(fail(HTTP_STATUS.conflict, messages.ended, path), VIEW_AS_REASONS.ended);
    const organisation = caller.organisation ?? "";
    return ok(HTTP_STATUS.ok, {
        ticket: claims.vas.ticket,
        mode: claims.vas.mode,
        member: party(caller.user.id, caller.user.name),
        organisation: party(organisation, MOCK_ORGANISATIONS[organisation]?.name ?? claims.vas.organisation),
        agent: party(claims.act.sub, claims.act.name),
        startedAt: iso(starts().get(sessionKey(claims)) ?? nowSeconds()),
        expiresAt: iso(claims.exp),
    });
});

export const endViewAs = withCaller(({ path, body }, _params, caller) => {
    const claims = caller.viewAs;
    if (!claims) return fail(HTTP_STATUS.unauthorized, messages.notViewing, path);
    const input = endViewAsSchema.safeParse(body);
    const cause = input.success ? input.data.cause : "ended";
    const started = starts().get(sessionKey(claims)) ?? nowSeconds();
    const durationSeconds = Math.max(0, Math.min(nowSeconds(), claims.exp) - started);
    starts().delete(sessionKey(claims));
    const ticket = ticketOf(claims.vas.ticket);
    const agent = [...mockStore().users.values()].find((user) => user.id === claims.act.sub);
    if (agent && caller.organisation) {
        orgAudit({ ...caller, user: agent, viewAs: null, staff: true }, caller.organisation, {
            action: "view_as.ended",
            target: ticket ? ticketTarget(ticket) : { type: "ticket", id: claims.vas.ticket, label: claims.vas.ticket },
            reason: null,
            changes: [
                { field: "member", before: null, after: caller.user.name },
                { field: "duration", before: null, after: `${Math.round(durationSeconds / SECONDS_PER_MINUTE)} min` },
                { field: "cause", before: null, after: cause },
            ],
        });
    }
    return ok(HTTP_STATUS.ok, { ticket: claims.vas.ticket, durationSeconds });
});

import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { AuditEntryDto } from "@/lib/contract/schemas";
import { MOCK_AUDIT_SEEDS } from "@/lib/data/mocks/vetting-evidence";
import { AUDIT } from "@/lib/compliance/constants";
import { hasAnyRole } from "@/lib/auth/roles";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { mockStore } from "@/lib/mocks/store";
import type { AuditQuery, MockAuditSeed } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";
import { auditQuerySchema } from "@/lib/validations/compliance";

export type AuditInput = Omit<AuditEntryDto, "id" | "at" | "actor" | "correlationId" | "viewAsBy"> & { scope: AuditQuery["scope"]; scopeId: string };
type StoredEntry = AuditEntryDto & { scope: AuditQuery["scope"]; scopeId: string };

const AUDIT_FORBIDDEN = "This audit scope is not readable by your role";
const holder = globalThis as typeof globalThis & { haulrAudit?: StoredEntry[] };

const actorOf = (email: string) => {
    const user = mockStore().users.get(email);
    return { id: user?.id ?? email, name: user?.name ?? email, role: user?.roles[0] ?? "" };
};

const seeded = (seed: MockAuditSeed, now: number): StoredEntry => ({
    id: `aud_${nanoid(10)}`,
    at: new Date(now - seed.hoursAgo * TIME_MS.hour).toISOString(),
    actor: actorOf(seed.actorEmail),
    organisation: null,
    viewAsBy: null,
    correlationId: nanoid(),
    scope: seed.scope,
    scopeId: seed.scopeId,
    action: seed.action,
    target: seed.target,
    reason: seed.reason,
    changes: seed.changes,
});

const entries = () => (holder.haulrAudit ??= MOCK_AUDIT_SEEDS.map((seed) => seeded(seed, new Date().getTime())));

export const callerActor = ({ user }: MockCaller): AuditEntryDto["actor"] => ({ id: user.id, name: user.name, role: user.roles[0] ?? "" });

export const recordAudit = (actor: AuditEntryDto["actor"], input: AuditInput) => {
    const entry: StoredEntry = { ...input, id: `aud_${nanoid(10)}`, at: new Date().toISOString(), actor, viewAsBy: null, correlationId: nanoid() };
    entries().push(entry);
    return entry;
};

const toDto = ({ id, at, actor, organisation, viewAsBy, action, target, reason, changes, correlationId }: StoredEntry): AuditEntryDto => ({
    id,
    at,
    actor,
    organisation,
    viewAsBy,
    action,
    target,
    reason,
    changes,
    correlationId,
});

const readable = (caller: MockCaller, scope: AuditQuery["scope"]) => caller.staff && hasAnyRole(caller.user.roles, AUDIT.readers[scope]);

export const listAuditLog = withCaller(({ path }, _params, caller) => {
    const query = auditQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { scope, scopeId, actor, action, from, to, cursor, limit = AUDIT.pageSize } = query.data;
    if (!readable(caller, scope)) return fail(HTTP_STATUS.forbidden, AUDIT_FORBIDDEN, path);
    const matching = entries()
        .filter((entry) => entry.scope === scope && (!scopeId || entry.scopeId === scopeId) && (!actor || entry.actor.id === actor) && (!action || entry.action === action))
        .filter((entry) => (!from || entry.at >= from) && (!to || entry.at <= to))
        .toSorted((left, right) => right.at.localeCompare(left.at));
    const start = cursor ? matching.findIndex((entry) => entry.id === cursor) + 1 : 0;
    const page = matching.slice(start, start + limit);
    const more = start + limit < matching.length;
    return ok(HTTP_STATUS.ok, { items: page.map(toDto), nextCursor: more ? (page.at(-1)?.id ?? null) : null, retentionYears: AUDIT.retentionYears });
});

import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { AuditEntryDto } from "@/lib/contract/schemas";
import { MOCK_AUDIT_NETWORK, MOCK_ORG_AUDIT_SEEDS } from "@/lib/data/mocks/audit";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { MOCK_AUDIT_SEEDS } from "@/lib/data/mocks/vetting-evidence";
import { AUDIT } from "@/lib/compliance/constants";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { fail } from "@/lib/mocks/http";
import { mockStore } from "@/lib/mocks/store";
import type { AuditFilters, AuditQuery, MockAuditSeed, MockOrgAuditSeed, RoleKey } from "@/lib/types";

type Optional = "actorType" | "apiKeyLabel" | "ip" | "userAgent" | "viewAsBy";
export type AuditInput = Omit<AuditEntryDto, "id" | "at" | "actor" | "correlationId" | Optional> &
    Partial<Pick<AuditEntryDto, Optional>> & { scope: AuditQuery["scope"]; scopeId: string; organisationId?: string | null; orgVisible?: boolean; at?: string };
type StoredEntry = AuditEntryDto & { scope: AuditQuery["scope"]; scopeId: string; organisationId: string | null; orgVisible: boolean };

export const AUDIT_MESSAGES = {
    forbidden: "This audit scope is not readable by your role",
    retention: "Audit entries are kept for {years} years; choose a range after {date}",
} as const;
const holder = globalThis as typeof globalThis & { haulrAudit?: StoredEntry[]; haulrAuditSources?: Set<string> };

const actorOf = (email: string) => {
    const user = mockStore().users.get(email);
    return { id: user?.id ?? email, name: user?.name ?? email, role: user?.roles[0] ?? "" };
};

const networkOf = (actor: AuditEntryDto["actor"], actorType: AuditEntryDto["actorType"]) => {
    const index = [...actor.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % MOCK_AUDIT_NETWORK.ips.length;
    if (actorType === "apiKey") return { ip: MOCK_AUDIT_NETWORK.ips[index], userAgent: MOCK_AUDIT_NETWORK.apiAgent };
    if (actorType === "staff") return { ip: MOCK_AUDIT_NETWORK.staffIp, userAgent: MOCK_AUDIT_NETWORK.agents[0] };
    return actorType === "system" ? { ip: null, userAgent: null } : { ip: MOCK_AUDIT_NETWORK.ips[index], userAgent: MOCK_AUDIT_NETWORK.agents[index] };
};

const typeOf = (actor: AuditEntryDto["actor"]): AuditEntryDto["actorType"] => (ROLE_GROUPS.internal.some((role) => role === actor.role) ? "staff" : "member");

export const recordAudit = (actor: AuditEntryDto["actor"], input: AuditInput) => {
    const actorType = input.actorType ?? typeOf(actor);
    const entry: StoredEntry = {
        ...networkOf(actor, actorType),
        ...input,
        id: `aud_${nanoid(10)}`,
        at: input.at ?? new Date().toISOString(),
        actor,
        actorType,
        apiKeyLabel: input.apiKeyLabel ?? null,
        viewAsBy: input.viewAsBy ?? null,
        correlationId: nanoid(),
        organisationId: input.organisationId ?? null,
        orgVisible: input.orgVisible ?? false,
    };
    entries().push(entry);
    return entry;
};

const vettingSeed = (seed: MockAuditSeed, now: number) =>
    recordAudit(actorOf(seed.actorEmail), { ...seed, organisation: null, at: new Date(now - seed.hoursAgo * TIME_MS.hour).toISOString() });

const orgSeed = (seed: MockOrgAuditSeed, now: number) => {
    const actor = seed.actorEmail ? actorOf(seed.actorEmail) : { id: seed.actorName ?? "", name: seed.actorName ?? "", role: seed.actorRole ?? "" };
    return recordAudit(actor, {
        scope: "organisation",
        scopeId: seed.organisation,
        organisationId: seed.organisation,
        orgVisible: true,
        organisation: MOCK_ORGANISATIONS[seed.organisation]?.name ?? null,
        actorType: seed.actorType,
        viewAsBy: seed.viewAsBy,
        apiKeyLabel: seed.apiKeyLabel,
        action: seed.action,
        target: seed.target,
        reason: seed.reason ?? null,
        changes: seed.changes ?? [],
        at: new Date(now - seed.hoursAgo * TIME_MS.hour).toISOString(),
    });
};

const SOURCES = { vetting: (now: number) => MOCK_AUDIT_SEEDS.forEach((seed) => vettingSeed(seed, now)), organisation: (now: number) => MOCK_ORG_AUDIT_SEEDS.forEach((seed) => orgSeed(seed, now)) };

function entries(): StoredEntry[] {
    const list = (holder.haulrAudit ??= []);
    const seeded = (holder.haulrAuditSources ??= new Set());
    Object.entries(SOURCES).forEach(([key, seed]) => {
        if (seeded.has(key)) return;
        seeded.add(key);
        seed(new Date().getTime());
    });
    return list;
}

export const callerActor = ({ user }: MockCaller): AuditEntryDto["actor"] => ({ id: user.id, name: user.name, role: user.roles[0] ?? "" });

export const recordCallerAudit = (caller: MockCaller, input: Pick<AuditInput, "action" | "target" | "reason" | "changes">) => {
    const organisationId = caller.staff ? null : caller.organisation;
    return recordAudit(callerActor(caller), {
        ...input,
        scope: organisationId ? "organisation" : "platform",
        scopeId: organisationId ?? "platform",
        organisationId,
        orgVisible: organisationId !== null,
        organisation: organisationId ? (MOCK_ORGANISATIONS[organisationId]?.name ?? null) : null,
        viewAsBy: caller.viewAs?.act.name ?? null,
    });
};

export const toAuditDto = (entry: StoredEntry, roles: readonly RoleKey[]): AuditEntryDto => {
    const { id, at, actor, actorType, apiKeyLabel, organisation, viewAsBy, action, target, reason, changes, correlationId, ip, userAgent } = entry;
    const network = hasAnyRole(roles, AUDIT.ipReaders) ? { ip, userAgent } : { ip: null, userAgent: null };
    return { id, at, actor, actorType, apiKeyLabel, organisation, viewAsBy, action, target, reason, changes, correlationId, ...network };
};

const orgReader = (caller: MockCaller) => !caller.staff && caller.organisation !== null && hasAnyRole(caller.user.roles, AUDIT.orgReaders);

export const inScope = (caller: MockCaller, scope: AuditQuery["scope"], scopeId: string | undefined) => {
    if (scope === "organisation" && orgReader(caller)) return (entry: StoredEntry) => entry.orgVisible && entry.organisationId === caller.organisation;
    if (!caller.staff || !hasAnyRole(caller.user.roles, AUDIT.readers[scope])) return null;
    if (scope === "organisation") return (entry: StoredEntry) => entry.orgVisible && entry.organisationId === scopeId;
    return (entry: StoredEntry) => entry.scope === scope && (!scopeId || entry.scopeId === scopeId);
};

export const filtered = (visible: (entry: StoredEntry) => boolean, { actor, actorType, action, targetType, targetId, from, to }: AuditFilters) =>
    entries()
        .filter(visible)
        .filter((entry) => (!actor || entry.actor.id === actor) && (!actorType || entry.actorType === actorType) && (!action || entry.action === action))
        .filter((entry) => (!targetType || entry.target.type === targetType) && (!targetId || entry.target.id.toLowerCase().includes(targetId.toLowerCase())))
        .filter((entry) => (!from || entry.at >= from) && (!to || entry.at <= to))
        .toSorted((left, right) => right.at.localeCompare(left.at));

export const retentionFloor = (now: number) => new Date(now - AUDIT.retentionYears * 365 * TIME_MS.day).toISOString();

export const retentionFailure = (from: string | undefined, path: string) => {
    const floor = retentionFloor(new Date().getTime());
    return from && from < floor ? fail(HTTP_STATUS.unprocessable, AUDIT_MESSAGES.retention.replace("{years}", String(AUDIT.retentionYears)).replace("{date}", floor.slice(0, 10)), path) : null;
};

export const auditEntriesFor = (caller: MockCaller, filters: AuditFilters) => (orgReader(caller) ? filtered(inScope(caller, "organisation", undefined) ?? (() => false), filters) : null);

export const auditEntryById = (id: string) => entries().find((entry) => entry.id === id) ?? null;

export const auditMark = () => entries().length;

export const recordedSince = (mark: number, actorId: string) => entries().slice(mark).some((entry) => entry.actor.id === actorId);

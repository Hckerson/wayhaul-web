import { nanoid } from "nanoid";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { TenderRuleDto } from "@/lib/contract/schemas";
import { MOCK_SCORECARDS } from "@/lib/data/mocks/bids";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { MOCK_TENDERS } from "@/lib/data/mocks/tenders";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { ineligibility, partyOf, tenderStore } from "@/lib/mocks/tender-engine";
import { samePlace } from "@/lib/tenders/view";
import type { MockPreferred, MockResponse, MockTenderRule } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";
import { carrierSearchSchema, preferredAddSchema, tenderRuleCreateSchema, tenderRuleUpdateSchema, tenderRuleVersionSchema } from "@/lib/validations/tenders";

const { messages } = MOCK_TENDERS;
const NO_SCORECARD = { onTimePercent: null, deliveredLoads: 0, loadsWithYou: 0, rating: null, ratingCount: 0 };
const iso = (instant: number) => new Date(instant).toISOString();

const shipperOf = (caller: MockCaller) => (caller.side === "shipper" && caller.organisation && hasAnyRole(caller.user.roles, ROLE_GROUPS.shipper) ? caller.organisation : null);

const scoped = (caller: MockCaller, path: string, edit: boolean, run: (organisation: string, now: number) => MockResponse): MockResponse => {
    const organisation = shipperOf(caller);
    if (!organisation) return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.invalid, path);
    if (edit && !hasAnyRole(caller.user.roles, ["shipper.admin"])) return fail(HTTP_STATUS.forbidden, messages.forbidden, path);
    return run(organisation, new Date().getTime());
};

const rosterOf = (organisation: string) => {
    const store = tenderStore();
    const found = store.preferred.get(organisation) ?? new Map<string, MockPreferred>();
    store.preferred.set(organisation, found);
    return found;
};

const rulesOf = (organisation: string) => [...tenderStore().rules.values()].filter((rule) => rule.organisation === organisation);

const toRule = (rule: MockTenderRule): TenderRuleDto => ({
    id: rule.id,
    version: rule.version,
    origin: rule.origin,
    destination: rule.destination,
    sequence: rule.carriers.map((carrier) => ({ carrier: partyOf(carrier), eligible: ineligibility(carrier) === null, ineligibleReason: ineligibility(carrier) })),
    windowMinutes: rule.windowMinutes,
    fallback: rule.fallback,
    updatedAt: iso(rule.updatedAt),
    updatedBy: rule.updatedBy,
});

const toPreferred = (organisation: string, carrier: string) => {
    const entry = rosterOf(organisation).get(carrier);
    return {
        carrier: partyOf(carrier),
        scorecard: MOCK_SCORECARDS[carrier] ?? NO_SCORECARD,
        eligible: ineligibility(carrier) === null,
        ineligibleReason: ineligibility(carrier),
        lanes: rulesOf(organisation).filter((rule) => rule.carriers.includes(carrier)).length,
        addedAt: iso(entry?.addedAt ?? 0),
        addedBy: entry?.addedBy ?? null,
    };
};

const carrierIds = () => Object.entries(MOCK_ORGANISATIONS).flatMap(([id, organisation]) => (organisation.side === "carrier" ? [id] : []));

export const listPreferred = withCaller(({ path }, _params, caller) =>
    scoped(caller, path, false, (organisation) => ok(HTTP_STATUS.ok, [...rosterOf(organisation).keys()].map((carrier) => toPreferred(organisation, carrier)))),
);

export const addPreferred = withCaller(({ path, body }, _params, caller) =>
    scoped(caller, path, true, (organisation, now) => {
        const input = preferredAddSchema.safeParse(body);
        if (!input.success || !carrierIds().includes(input.data.carrierId)) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
        const roster = rosterOf(organisation);
        if (roster.has(input.data.carrierId)) return fail(HTTP_STATUS.conflict, messages.duplicateCarrier, path);
        roster.set(input.data.carrierId, { addedAt: now, addedBy: caller.user.name });
        return ok(HTTP_STATUS.created, toPreferred(organisation, input.data.carrierId));
    }),
);

export const removePreferred = withCaller(({ path }, { carrierId }, caller) =>
    scoped(caller, path, true, (organisation, now) => {
        if (!rosterOf(organisation).delete(carrierId)) return fail(HTTP_STATUS.notFound, messages.missing, path);
        const changed = rulesOf(organisation).filter((rule) => rule.carriers.includes(carrierId));
        changed.forEach((rule) => Object.assign(rule, { carriers: rule.carriers.filter((carrier) => carrier !== carrierId), version: rule.version + 1, updatedAt: now, updatedBy: caller.user.name }));
        return ok(HTTP_STATUS.ok, { carrierId, rulesChanged: changed.length });
    }),
);

export const searchCarriers = withCaller(({ path }, _params, caller) =>
    scoped(caller, path, false, (organisation) => {
        const query = carrierSearchSchema.safeParse(queryOf(path));
        if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
        const wanted = query.data.q.toLowerCase();
        const roster = rosterOf(organisation);
        const matches = carrierIds().filter((carrier) => MOCK_ORGANISATIONS[carrier].name.toLowerCase().includes(wanted));
        return ok(HTTP_STATUS.ok, matches.map((carrier) => ({ carrier: partyOf(carrier), eligible: ineligibility(carrier) === null, ineligibleReason: ineligibility(carrier), preferred: roster.has(carrier) })));
    }),
);

export const listRules = withCaller(({ path }, _params, caller) => scoped(caller, path, false, (organisation) => ok(HTTP_STATUS.ok, rulesOf(organisation).map(toRule))));

const staleRule = (rule: MockTenderRule, path: string) =>
    fail(HTTP_STATUS.preconditionFailed, messages.stale, path, undefined, { changedBy: rule.updatedBy ?? null, changedAt: iso(rule.updatedAt) });

export const createRule = withCaller(({ path, body }, _params, caller) =>
    scoped(caller, path, true, (organisation, now) => {
        const input = tenderRuleCreateSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
        const { origin, destination, carrierIds: carriers, windowMinutes, fallback } = input.data;
        if (rulesOf(organisation).some((rule) => samePlace(rule.origin, origin) && samePlace(rule.destination, destination))) return fail(HTTP_STATUS.conflict, messages.duplicateRule, path);
        const rule: MockTenderRule = { id: `tr_${nanoid(8)}`, organisation, version: 1, origin, destination, carriers, windowMinutes, fallback, updatedAt: now, updatedBy: caller.user.name };
        tenderStore().rules.set(rule.id, rule);
        return ok(HTTP_STATUS.created, toRule(rule));
    }),
);

const ownRule = (organisation: string, ruleId: string) => {
    const rule = tenderStore().rules.get(ruleId);
    return rule && rule.organisation === organisation ? rule : null;
};

export const updateRule = withCaller(({ path, body }, { ruleId }, caller) =>
    scoped(caller, path, true, (organisation, now) => {
        const rule = ownRule(organisation, ruleId);
        if (!rule) return fail(HTTP_STATUS.notFound, messages.missing, path);
        const input = tenderRuleUpdateSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
        if (input.data.version !== rule.version) return staleRule(rule, path);
        Object.assign(rule, { carriers: input.data.carrierIds, windowMinutes: input.data.windowMinutes, fallback: input.data.fallback, version: rule.version + 1, updatedAt: now, updatedBy: caller.user.name });
        return ok(HTTP_STATUS.ok, toRule(rule));
    }),
);

export const deleteRule = withCaller(({ path, body }, { ruleId }, caller) =>
    scoped(caller, path, true, (organisation) => {
        const rule = ownRule(organisation, ruleId);
        if (!rule) return fail(HTTP_STATUS.notFound, messages.missing, path);
        const input = tenderRuleVersionSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
        if (input.data.version !== rule.version) return staleRule(rule, path);
        tenderStore().rules.delete(rule.id);
        return ok(HTTP_STATUS.ok, { ruleId: rule.id });
    }),
);

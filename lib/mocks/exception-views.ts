import { TIME_MS } from "@/lib/constants";
import { actOnExceptionDtoSchema, type ExceptionContactDto, type ExceptionDto, type ExceptionItemDto } from "@/lib/contract/schemas";
import { MOCK_DISPATCH_CONTACTS } from "@/lib/data/mocks/drivers";
import { MOCK_ACTION_STATUSES, MOCK_ACTION_TYPES, MOCK_EXCEPTION_RULES, MOCK_EXCEPTION_TEXT, MOCK_SEVERITY_WEIGHT, MOCK_SHIPPER_CONTACTS } from "@/lib/data/mocks/exceptions";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { EXCEPTION_SCOPES } from "@/lib/ops/constants";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { toLoadDetail } from "@/lib/mocks/load-views";
import { mockStore } from "@/lib/mocks/store";
import type { ExceptionType, MockException, MockLoad, RoleKey } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

const ACTIONS = actOnExceptionDtoSchema.shape.action.options;
const scoped = (roles: readonly RoleKey[]) => roles.flatMap((role): readonly ExceptionType[] => EXCEPTION_SCOPES[role] ?? []);

export const scopeOf = (caller: MockCaller) => new Set(scoped(caller.user.roles));

export const riskOf = (record: MockException, now: number) =>
    Math.min(MOCK_EXCEPTION_RULES.riskMax, Math.round(MOCK_SEVERITY_WEIGHT[record.severity] + ((now - record.raisedAt) / TIME_MS.hour) * MOCK_EXCEPTION_RULES.riskPerHour));

const laneOf = (load: MockLoad) => {
    const city = (index: number) => MOCK_FACILITIES[load.stops[index].facility].city;
    return fillTemplate(MOCK_EXCEPTION_TEXT.lane, { origin: city(0), destination: city(load.stops.length - 1) });
};

export const toExceptionItem = (record: MockException, caller: MockCaller, now: number): ExceptionItemDto => {
    const load = freightStore().loads.get(record.loadId);
    return {
        id: record.id,
        type: record.type,
        severity: record.severity,
        riskScore: riskOf(record, now),
        loadId: record.loadId,
        lane: load ? laneOf(load) : record.loadId,
        status: record.status,
        owner: record.owner ? { ...record.owner, mine: record.owner.id === caller.user.id } : null,
        raisedAt: new Date(record.raisedAt).toISOString(),
        version: record.version,
    };
};

export const allowedActions = (record: MockException, load: MockLoad) =>
    ACTIONS.filter(
        (action) =>
            MOCK_ACTION_TYPES[action].includes(record.type) &&
            MOCK_ACTION_STATUSES[action].includes(load.status) &&
            (action !== "retender" || load.carrier !== null) &&
            !record.history.some((entry) => entry.kind === "detentionApproved" && action === "approveDetention"),
    );

const contactsOf = (load: MockLoad): ExceptionContactDto[] => {
    const shipper = MOCK_SHIPPER_CONTACTS[load.shipper];
    const dispatch = load.carrier ? MOCK_DISPATCH_CONTACTS[load.carrier] : undefined;
    const driver = load.driver ? [...mockStore().users.values()].find((user) => user.id === load.driver) : undefined;
    const name = (organisation: string) => MOCK_ORGANISATIONS[organisation]?.name ?? organisation;
    return [
        ...(shipper ? [{ party: "shipper" as const, organisation: name(load.shipper), ...shipper }] : []),
        ...(dispatch && load.carrier ? [{ party: "carrier" as const, organisation: name(load.carrier), ...dispatch }] : []),
        ...(driver && load.carrier ? [{ party: "driver" as const, organisation: name(load.carrier), name: driver.name, phone: null }] : []),
    ];
};

const agentsFor = (record: MockException, caller: MockCaller) =>
    [...mockStore().users.values()].filter((user) => user.id !== caller.user.id && scoped(user.roles).includes(record.type)).map(({ id, name }) => ({ id, name }));

export const toException = (record: MockException, load: MockLoad, caller: MockCaller, now: number): ExceptionDto => ({
    ...toExceptionItem(record, caller, now),
    rule: record.rule,
    evidence: [...record.evidence],
    load: toLoadDetail(load, caller, now),
    contacts: contactsOf(load),
    history: [...record.history].reverse(),
    allowedActions: record.status === "open" ? allowedActions(record, load) : [],
    detentionCents: record.detentionCents,
    resolution: record.resolution,
    handoffAgents: agentsFor(record, caller),
});

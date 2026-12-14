import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { exceptionVersionDtoSchema, type ExceptionHistoryDto } from "@/lib/contract/schemas";
import { MOCK_EXCEPTION_TEXT } from "@/lib/data/mocks/exceptions";
import { EXCEPTION_QUEUE } from "@/lib/ops/constants";
import { applyAction } from "@/lib/mocks/exception-actions";
import { exceptionById, exceptionStore } from "@/lib/mocks/exception-store";
import { allowedActions, riskOf, scopeOf, toException, toExceptionItem } from "@/lib/mocks/exception-views";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { notify } from "@/lib/mocks/notify";
import { mockStore } from "@/lib/mocks/store";
import type { MockException, MockResponse } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryOf } from "@/lib/validations/freight";
import { actOnExceptionSchema, exceptionQuerySchema, handOffExceptionSchema, resolveExceptionSchema } from "@/lib/validations/exceptions";

const { messages } = MOCK_EXCEPTION_TEXT;
const AGES = { hour: TIME_MS.hour, day: TIME_MS.day } as const;
const now = () => new Date().getTime();

type Opened = { ok: true; record: MockException } | { ok: false; refusal: MockResponse };

const answer = (record: MockException, caller: MockCaller, path: string) => {
    const load = freightStore().loads.get(record.loadId);
    return load ? ok(HTTP_STATUS.ok, toException(record, load, caller, now())) : fail(HTTP_STATUS.notFound, messages.missing, path);
};

const note = (record: MockException, caller: MockCaller, kind: ExceptionHistoryDto["kind"], text: string | null) => {
    record.history.push({ id: nanoid(), kind, byName: caller.user.name, at: new Date().toISOString(), note: text });
    record.version += 1;
};

const open = (exceptionId: string, version: number, caller: MockCaller, path: string, mustOwn: boolean): Opened => {
    const record = exceptionById(exceptionId, now());
    const refuse = (refusal: MockResponse): Opened => ({ ok: false, refusal });
    if (!record || !scopeOf(caller).has(record.type)) return refuse(fail(HTTP_STATUS.notFound, messages.missing, path));
    if (record.status !== "open") return refuse(fail(HTTP_STATUS.conflict, messages.missing, path));
    const theirs = record.owner && record.owner.id !== caller.user.id;
    if (theirs && !mustOwn) return refuse(fail(HTTP_STATUS.conflict, fillTemplate(messages.claimed, { name: record.owner?.name ?? "" }), path));
    if (mustOwn && (!record.owner || theirs)) return refuse(fail(HTTP_STATUS.forbidden, messages.notOwner, path));
    if (version !== record.version) {
        const last = record.history.at(-1);
        return refuse(fail(HTTP_STATUS.preconditionFailed, messages.stale, path, undefined, { changedBy: last?.byName ?? null, changedAt: last?.at ?? null }));
    }
    return { ok: true, record };
};

export const exceptionQueue = withCaller(({ path }, _params, caller) => {
    const query = exceptionQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { type, severity, owner, age, limit = EXCEPTION_QUEUE.pageSize } = query.data;
    const scope = scopeOf(caller);
    if (scope.size === 0) return fail(HTTP_STATUS.forbidden, messages.forbidden, path);
    const at = now();
    const shown = [...exceptionStore(at).values()].filter(
        (record) =>
            record.status === "open" &&
            scope.has(record.type) &&
            (!type || record.type === type) &&
            (!severity || record.severity === severity) &&
            (owner !== "mine" || record.owner?.id === caller.user.id) &&
            (owner !== "unclaimed" || record.owner === null) &&
            (!age || at - record.raisedAt >= AGES[age]),
    );
    return ok(HTTP_STATUS.ok, shown.sort((first, second) => riskOf(second, at) - riskOf(first, at)).slice(0, limit).map((record) => toExceptionItem(record, caller, at)));
});

export const findException = withCaller(({ path }, { exceptionId }, caller) => {
    const record = exceptionById(exceptionId, now());
    return record && record.status === "open" && scopeOf(caller).has(record.type) ? answer(record, caller, path) : fail(HTTP_STATUS.notFound, messages.missing, path);
});

export const claimNextException = withCaller(({ path }, _params, caller) => {
    const at = now();
    const scope = scopeOf(caller);
    const next = [...exceptionStore(at).values()]
        .filter((record) => record.status === "open" && record.owner === null && scope.has(record.type))
        .sort((first, second) => riskOf(second, at) - riskOf(first, at))[0];
    if (!next) return fail(HTTP_STATUS.notFound, messages.empty, path);
    next.owner = { id: caller.user.id, name: caller.user.name };
    note(next, caller, "claimed", null);
    return answer(next, caller, path);
});

const ownership = (claiming: boolean) =>
    withCaller(({ path, body }, { exceptionId }, caller) => {
        const input = exceptionVersionDtoSchema.safeParse(body);
        if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
        const opened = open(exceptionId, input.data.version, caller, path, !claiming);
        if (!opened.ok) return opened.refusal;
        opened.record.owner = claiming ? { id: caller.user.id, name: caller.user.name } : null;
        note(opened.record, caller, claiming ? "claimed" : "released", null);
        return answer(opened.record, caller, path);
    });

export const claimException = ownership(true);
export const releaseException = ownership(false);

export const handOffException = withCaller(({ path, body }, { exceptionId }, caller) => {
    const input = handOffExceptionSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const opened = open(exceptionId, input.data.version, caller, path, true);
    if (!opened.ok) return opened.refusal;
    const agent = [...mockStore().users.values()].find((user) => user.id === input.data.agentId);
    const load = freightStore().loads.get(opened.record.loadId);
    if (!agent || !load || !toException(opened.record, load, caller, now()).handoffAgents.some((candidate) => candidate.id === agent.id)) return fail(HTTP_STATUS.unprocessable, messages.agent, path);
    opened.record.owner = { id: agent.id, name: agent.name };
    note(opened.record, caller, "handedOff", `${agent.name}: ${input.data.note}`);
    notify([agent.id], "exceptionHandedOff", { loadId: opened.record.loadId, exceptionId: opened.record.id });
    return answer(opened.record, caller, path);
});

export const actOnException = withCaller(({ path, body }, { exceptionId }, caller) => {
    const input = actOnExceptionSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const repeat = exceptionById(exceptionId, now());
    if (repeat?.keys.includes(input.data.idempotencyKey)) return answer(repeat, caller, path);
    const opened = open(exceptionId, input.data.version, caller, path, true);
    if (!opened.ok) return opened.refusal;
    const { record } = opened;
    const load = freightStore().loads.get(record.loadId);
    if (!load) return fail(HTTP_STATUS.notFound, messages.missing, path);
    if (!allowedActions(record, load).includes(input.data.action)) return fail(HTTP_STATUS.conflict, messages.moved, path);
    const kind = applyAction(record, load, caller, input.data);
    record.keys.push(input.data.idempotencyKey);
    note(record, caller, kind, input.data.note || null);
    return answer(record, caller, path);
});

export const resolveException = withCaller(({ path, body }, { exceptionId }, caller) => {
    const input = resolveExceptionSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const repeat = exceptionById(exceptionId, now());
    if (repeat?.keys.includes(input.data.idempotencyKey)) return answer(repeat, caller, path);
    const opened = open(exceptionId, input.data.version, caller, path, true);
    if (!opened.ok) return opened.refusal;
    const { record } = opened;
    const text = input.data.note || null;
    record.status = "resolved";
    record.resolution = { reasonCode: input.data.reasonCode, note: text, byName: caller.user.name, at: new Date().toISOString() };
    record.keys.push(input.data.idempotencyKey);
    note(record, caller, "resolved", text);
    return answer(record, caller, path);
});

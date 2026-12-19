import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_MONITORING_OUTAGE_USER, MOCK_MONITORING_RIVAL, MOCK_MONITORING_TEXT } from "@/lib/data/mocks/monitoring";
import { COMPLIANCE_DASHBOARD } from "@/lib/compliance/constants";
import { callerActor, recordAudit } from "@/lib/mocks/audit-store";
import { isReviewer } from "@/lib/mocks/compliance-queue";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { monitoringEvents } from "@/lib/mocks/monitoring-events";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryOf } from "@/lib/validations/freight";
import { monitoringAcknowledgeSchema, monitoringQuerySchema } from "@/lib/validations/compliance";

const REGISTRY_LAG_MS = 10 * TIME_MS.minute;

export const listMonitoring = withCaller(({ path }, _params, caller) => {
    if (!isReviewer(caller)) return fail(HTTP_STATUS.forbidden, MOCK_MONITORING_TEXT.forbidden, path);
    const query = monitoringQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { acknowledged = "false", cursor, limit = COMPLIANCE_DASHBOARD.pageSize } = query.data;
    const now = new Date().getTime();
    const items = monitoringEvents(now)
        .map(({ event }) => event)
        .filter((event) => (event.acknowledged !== null) === (acknowledged === "true"))
        .toSorted((first, second) => Date.parse(second.effectiveAt) - Date.parse(first.effectiveAt) || first.id.localeCompare(second.id));
    const start = cursor ? items.findIndex((event) => event.id === cursor) + 1 : 0;
    const page = items.slice(start, start + limit);
    const outage = caller.user.email === MOCK_MONITORING_OUTAGE_USER.email;
    return ok(HTTP_STATUS.ok, {
        items: page,
        nextCursor: start + limit < items.length ? (page.at(-1)?.id ?? null) : null,
        total: items.length,
        registry: { source: outage ? "unavailable" : "ok", fetchedAt: new Date(now - (outage ? MOCK_MONITORING_TEXT.outageHours * TIME_MS.hour : REGISTRY_LAG_MS)).toISOString() },
    });
});

export const acknowledgeMonitoring = withCaller(({ path, body }, { eventId }, caller) => {
    if (!isReviewer(caller)) return fail(HTTP_STATUS.forbidden, MOCK_MONITORING_TEXT.forbidden, path);
    const input = monitoringAcknowledgeSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const found = monitoringEvents(new Date().getTime()).find(({ event }) => event.id === eventId);
    if (!found) return fail(HTTP_STATUS.notFound, MOCK_MONITORING_TEXT.missing, path);
    const { event, state } = found;
    const at = new Date().toISOString();
    const rival = event.carrier.id === MOCK_MONITORING_RIVAL.organisation && event.type === MOCK_MONITORING_RIVAL.type;
    if (rival && !state.rivalPlayed && state.acknowledged === null) {
        state.rivalPlayed = true;
        state.acknowledged = { byName: MOCK_MONITORING_RIVAL.byName, note: MOCK_MONITORING_RIVAL.note, at };
        state.version += 1;
    }
    if (state.acknowledged !== null || input.data.version !== state.version) {
        const name = state.acknowledged?.byName ?? "";
        return fail(HTTP_STATUS.conflict, fillTemplate(MOCK_MONITORING_TEXT.acknowledgedMeanwhile, { name }), path, undefined, { changedBy: name || null, changedAt: state.acknowledged?.at ?? null });
    }
    state.acknowledged = { byName: caller.user.name, note: input.data.note, at };
    state.version += 1;
    recordAudit(callerActor(caller), {
        scope: "carrier",
        scopeId: event.carrier.id,
        organisation: null,
        target: { type: "monitoringEvent", id: event.id, label: event.carrier.name },
        action: "monitoring_event.acknowledged",
        reason: input.data.note,
        changes: [{ field: event.detail, before: null, after: input.data.note }],
    });
    return ok(HTTP_STATUS.ok, { ...event, version: state.version, acknowledged: state.acknowledged });
});

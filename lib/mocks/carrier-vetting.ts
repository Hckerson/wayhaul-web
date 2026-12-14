import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { VettingDecisionInputDto } from "@/lib/contract/schemas";
import { MOCK_VETTING_TEXT } from "@/lib/data/mocks/vetting-evidence";
import { COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { callerActor, recordAudit } from "@/lib/mocks/audit-store";
import type { CarrierRecord } from "@/lib/mocks/carrier-onboarding-store";
import { applyDecision, auditTarget } from "@/lib/mocks/carrier-vetting-decide";
import { applicationOf, vettingSeedOf, vettingStateOf } from "@/lib/mocks/carrier-vetting-store";
import { approvalBlockOf, vettingView } from "@/lib/mocks/carrier-vetting-view";
import { withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok, UNAVAILABLE } from "@/lib/mocks/http";
import type { MockParams, MockRequest, MockResponse } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { signalReviewSchema, vettingDecisionSchema } from "@/lib/validations/compliance";

const text = MOCK_VETTING_TEXT;
type Reviewing = (record: CarrierRecord, caller: MockCaller, request: MockRequest, params: MockParams) => MockResponse;

const reviewing = (handler: Reviewing) =>
    withCaller((request, params, caller) => {
        if (!caller.staff || !hasAnyRole(caller.user.roles, COMPLIANCE_ROLES)) return fail(HTTP_STATUS.forbidden, text.forbidden, request.path);
        const record = typeof params.carrierId === "string" ? applicationOf(params.carrierId) : null;
        return record ? handler(record, caller, request, params) : fail(HTTP_STATUS.notFound, text.missing, request.path);
    });

export const readVetting = reviewing((record, caller) => ok(HTTP_STATUS.ok, vettingView(record, caller)));

export const refreshVetting = reviewing((record, caller, { path }) => {
    if (vettingSeedOf(record.organisation).sourceDown) return fail(HTTP_STATUS.serviceUnavailable, UNAVAILABLE, path);
    vettingStateOf(record.organisation).fetchedAt = new Date().getTime();
    recordAudit(callerActor(caller), { ...auditTarget(record), action: "vetting.source_refreshed", reason: null, changes: [] });
    return ok(HTTP_STATUS.ok, vettingView(record, caller));
});

export const reviewSignal = reviewing((record, caller, { path, body }, { signalId }) => {
    const input = signalReviewSchema.safeParse(body);
    const signal = vettingSeedOf(record.organisation).signals.find((entry) => entry.id === signalId);
    const state = signal ? vettingStateOf(record.organisation).signals.get(signal.id) : undefined;
    if (!input.success || !signal || !state) return fail(HTTP_STATUS.unprocessable, text.missing, path);
    const at = new Date().toISOString();
    if (signal.rivalReview && !state.rivalPlayed) {
        state.rivalPlayed = true;
        state.reviewed = { ...signal.rivalReview, at };
        state.version += 1;
    }
    if (input.data.version !== state.version)
        return fail(HTTP_STATUS.preconditionFailed, fillTemplate(text.signalReviewed, { name: state.reviewed?.byName ?? "" }), path, undefined, {
            changedBy: state.reviewed?.byName ?? null,
            changedAt: state.reviewed?.at ?? null,
        });
    state.reviewed = { byName: caller.user.name, at, note: input.data.note };
    state.version += 1;
    recordAudit(callerActor(caller), { ...auditTarget(record), action: "vetting.signal_reviewed", reason: input.data.note, changes: [{ field: signal.title, before: null, after: input.data.note }] });
    return ok(HTTP_STATUS.ok, vettingView(record, caller));
});

const refusal = (record: CarrierRecord, caller: MockCaller, input: VettingDecisionInputDto) => {
    const view = vettingView(record, caller);
    if (!view.decisions.includes(input.decision)) return text.notAllowed;
    if (input.decision !== "approve") return null;
    if (approvalBlockOf(view.authority.safety)) return text.blocked;
    const conditional = view.authority.safety.rating === "Conditional";
    return conditional && (input.reasonCode !== "conditionalAccepted" || !input.conditionalReason) ? text.conditional : null;
};

export const decideVetting = reviewing((record, caller, { path, body }) => {
    const input = vettingDecisionSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, text.notAllowed, path);
    const state = vettingStateOf(record.organisation);
    const rival = vettingSeedOf(record.organisation).rivalDecision;
    if (rival && !state.rivalPlayed) {
        state.rivalPlayed = true;
        applyDecision(record, { id: rival.byName, name: rival.byName, role: COMPLIANCE_ROLES[0] }, { ...rival, version: record.version, requested: [], conditionalReason: null });
        const message = fillTemplate(text.decidedMeanwhile, { name: rival.byName, decision: text.decisions[rival.decision] });
        return fail(HTTP_STATUS.conflict, message, path, undefined, { changedBy: rival.byName, changedAt: state.lastDecision?.at ?? null });
    }
    if (input.data.version !== record.version) return fail(HTTP_STATUS.preconditionFailed, text.stale, path, undefined, { changedBy: state.lastDecision?.byName ?? null, changedAt: state.lastDecision?.at ?? null });
    const refused = refusal(record, caller, input.data);
    if (refused) return fail(HTTP_STATUS.unprocessable, refused, path);
    applyDecision(record, callerActor(caller), input.data);
    return ok(HTTP_STATUS.ok, vettingView(record, caller));
});

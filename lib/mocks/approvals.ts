import { APPROVALS } from "@/lib/approvals/constants";
import { HTTP_STATUS } from "@/lib/constants";
import type { ApprovalLaneDto, ApprovalRequestDto, DecideApprovalDto } from "@/lib/contract/schemas";
import { MOCK_APPROVAL_MESSAGES as messages, MOCK_LANE_STATS } from "@/lib/data/mocks/approvals";
import { CURRENCY } from "@/lib/loads/constants";
import { APPROVAL_COMPLETERS, lapse } from "@/lib/mocks/approval-completers";
import { approvalStore } from "@/lib/mocks/approval-store";
import { decidersFor, decides, laneKey, toApproval, visible } from "@/lib/mocks/approval-views";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import type { MockApproval, MockResponse } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { approvalListQuerySchema, decideApprovalSchema } from "@/lib/validations/approvals";
import { queryOf } from "@/lib/validations/freight";

const DECIDED_STATUS = { approve: "approved", reject: "rejected", requestChanges: "changesRequested" } as const;

const swept = (now: number) => {
    const requests = [...approvalStore().requests.values()];
    requests.forEach((request) => lapse(request, now));
    return requests;
};

const found = (caller: MockCaller, requestId: string, now: number) => {
    const request = swept(now).find(({ id }) => id === requestId);
    return request && visible(caller, request) ? request : null;
};

const shown = (requests: readonly MockApproval[], caller: MockCaller, now: number) =>
    requests.flatMap((request) => {
        const view = toApproval(request, caller, now);
        return view ? [view] : [];
    });

const byDeadline = (one: ApprovalRequestDto, other: ApprovalRequestDto) => Date.parse(one.deadline) - Date.parse(other.deadline);
const byDecision = (one: ApprovalRequestDto, other: ApprovalRequestDto) => Date.parse(other.decision?.at ?? other.createdAt) - Date.parse(one.decision?.at ?? one.createdAt);

export const listApprovals = withCaller(({ path }, _params, caller) => {
    const query = approvalListQuerySchema.safeParse(queryOf(path));
    if (!query.success || !caller.organisation) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { view = "decide", type, cursor, limit = APPROVALS.pageSize } = query.data;
    const now = new Date().getTime();
    const items = shown(swept(now).filter((request) => visible(caller, request) && (!type || request.type === type)), caller, now);
    const picked =
        view === "decide"
            ? items.filter(({ canDecide }) => canDecide).sort(byDeadline)
            : view === "mine"
              ? items.filter(({ mine }) => mine).sort((one, other) => Number(other.status === "pending") - Number(one.status === "pending") || byDecision(one, other))
              : items.filter(({ status }) => status !== "pending").sort(byDecision);
    const offset = Number(cursor ?? 0) || 0;
    const next = offset + limit < picked.length ? String(offset + limit) : null;
    return ok(HTTP_STATUS.ok, { items: picked.slice(offset, offset + limit), total: picked.length, nextCursor: next, approvers: decidersFor(caller.organisation, caller.user.email, now), checkedAt: new Date(now).toISOString() });
});

export const viewApproval = withCaller(({ path }, { requestId }, caller) => {
    const now = new Date().getTime();
    const request = found(caller, requestId, now);
    const view = request ? toApproval(request, caller, now) : null;
    return view ? ok(HTTP_STATUS.ok, view) : fail(HTTP_STATUS.notFound, messages.missing, path);
});

export const approvalLane = withCaller(({ path }, { requestId }, caller) => {
    const now = new Date().getTime();
    const request = found(caller, requestId, now);
    const load = request ? freightStore().loads.get(request.loadId) : undefined;
    if (!request || !load) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const lane = laneKey(load);
    const stats = MOCK_LANE_STATS[lane];
    const similar = [...approvalStore().requests.values()].flatMap((other) => {
        const otherLoad = freightStore().loads.get(other.loadId);
        return other.id !== request.id && other.decision && otherLoad && laneKey(otherLoad) === lane && other.organisation === request.organisation
            ? [{ requestId: other.id, loadId: other.loadId, amountCents: other.amountCents, decision: other.decision.decision, by: other.decision.by, at: other.decision.at }]
            : [];
    });
    const view: ApprovalLaneDto = {
        medianCents: stats?.medianCents ?? null,
        minCents: stats?.minCents ?? null,
        maxCents: stats?.maxCents ?? null,
        sample: stats?.sample ?? 0,
        periodDays: APPROVALS.periodDays,
        currency: CURRENCY,
        similar,
    };
    return ok(HTTP_STATUS.ok, view);
});

export const decide = (request: MockApproval, caller: MockCaller, input: DecideApprovalDto, path: string): MockResponse => {
    const now = new Date().getTime();
    const result = () => {
        const view = toApproval(request, caller, now);
        return view ? ok(HTTP_STATUS.ok, { request: view, outcome: request.decision?.outcome ?? "failed" }) : fail(HTTP_STATUS.notFound, messages.missing, path);
    };
    if (request.keys.includes(input.idempotencyKey)) return result();
    lapse(request, now);
    if (request.status === "expired") return fail(HTTP_STATUS.conflict, messages.expired, path);
    if (request.status !== "pending") return fail(HTTP_STATUS.conflict, request.decision ? fillTemplate(messages.decided, { name: request.decision.by }) : messages.missing, path);
    if (request.requester === caller.user.email) return fail(HTTP_STATUS.forbidden, messages.own, path);
    if (!decides(caller, request.organisation)) return fail(HTTP_STATUS.forbidden, messages.approver, path);
    if (input.version !== request.version) return fail(HTTP_STATUS.preconditionFailed, messages.changed, path);
    const completer = APPROVAL_COMPLETERS[request.type];
    if (!completer) return fail(HTTP_STATUS.serviceUnavailable, messages.unavailable, path);
    if (input.decision === "requestChanges" && !completer.changes) return fail(HTTP_STATUS.unprocessable, messages.noChanges, path);

    const reason = input.reason ?? null;
    const outcome =
        input.decision === "approve" ? completer.approve(request, caller, input.idempotencyKey) : completer.reject(request, caller, reason, input.decision === "requestChanges", input.idempotencyKey);
    Object.assign(request, {
        status: DECIDED_STATUS[input.decision],
        version: request.version + 1,
        decision: { decision: input.decision, by: caller.user.name, at: new Date(now).toISOString(), reason, outcome },
        keys: [...request.keys, input.idempotencyKey],
    });
    return result();
};

export const decideApproval = withCaller(({ path, body }, { requestId }, caller) => {
    const request = found(caller, requestId, new Date().getTime());
    if (!request) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const input = decideApprovalSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.reason, path);
    return decide(request, caller, input.data, path);
});

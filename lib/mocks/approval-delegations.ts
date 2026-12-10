import { nanoid } from "nanoid";
import { APPROVER_ROLES } from "@/lib/approvals/constants";
import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { ApprovalDelegationDto } from "@/lib/contract/schemas";
import { MOCK_APPROVAL_MESSAGES as messages } from "@/lib/data/mocks/approvals";
import { approvalStore } from "@/lib/mocks/approval-store";
import { decides } from "@/lib/mocks/approval-views";
import { withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { mockStore } from "@/lib/mocks/store";
import type { MockDelegation } from "@/lib/types";
import { delegationSchema } from "@/lib/validations/approvals";

const eligibleFor = (caller: MockCaller) => {
    const store = mockStore();
    return [...store.users.values()].filter((user) => user.id !== caller.user.id && store.memberships.get(user.email) === caller.organisation && hasAnyRole(user.roles, APPROVER_ROLES));
};

const mineOf = (caller: MockCaller, now: number) =>
    [...approvalStore().delegations.values()].filter((delegation) => delegation.delegator === caller.user.email && !delegation.endedAt && Date.parse(delegation.to) > now);

const toDelegation = (delegation: MockDelegation, now: number): ApprovalDelegationDto => {
    const delegate = [...mockStore().users.values()].find((user) => user.email === delegation.delegate);
    return { id: delegation.id, delegate: { id: delegate?.id ?? delegation.delegate, name: delegate?.name ?? delegation.delegate }, from: delegation.from, to: delegation.to, active: Date.parse(delegation.from) <= now };
};

export const listDelegations = withCaller(({ path }, _params, caller) => {
    if (!caller.organisation || !decides(caller, caller.organisation)) return fail(HTTP_STATUS.forbidden, messages.approver, path);
    const now = new Date().getTime();
    return ok(HTTP_STATUS.ok, {
        items: mineOf(caller, now)
            .sort((one, other) => Date.parse(one.from) - Date.parse(other.from))
            .map((delegation) => toDelegation(delegation, now)),
        eligible: eligibleFor(caller).map(({ id, name }) => ({ id, name })),
        checkedAt: new Date(now).toISOString(),
    });
});

export const createDelegation = withCaller(({ path, body }, _params, caller) => {
    if (!caller.organisation || !decides(caller, caller.organisation)) return fail(HTTP_STATUS.forbidden, messages.approver, path);
    const input = delegationSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.delegateDates, path);
    const now = new Date().getTime();
    const { delegateId, from, to, idempotencyKey } = input.data;
    const repeat = [...approvalStore().delegations.values()].find(({ keys }) => keys.includes(idempotencyKey));
    if (repeat) return ok(HTTP_STATUS.ok, toDelegation(repeat, now));
    const delegate = eligibleFor(caller).find(({ id }) => id === delegateId);
    if (!delegate) return fail(HTTP_STATUS.unprocessable, messages.delegateIneligible, path);
    const start = Date.parse(from);
    const end = Date.parse(to);
    if (mineOf(caller, now).some((other) => start < Date.parse(other.to) && end > Date.parse(other.from))) return fail(HTTP_STATUS.unprocessable, messages.delegateOverlap, path);

    const delegation: MockDelegation = {
        id: `dlg_${nanoid()}`,
        organisation: caller.organisation,
        delegator: caller.user.email,
        delegate: delegate.email,
        from: new Date(start).toISOString(),
        to: new Date(end).toISOString(),
        endedAt: null,
        keys: [idempotencyKey],
    };
    approvalStore().delegations.set(delegation.id, delegation);
    return ok(HTTP_STATUS.created, toDelegation(delegation, now));
});

export const endDelegation = withCaller(({ path }, { delegationId }, caller) => {
    const delegation = approvalStore().delegations.get(delegationId);
    if (!delegation || delegation.delegator !== caller.user.email || delegation.endedAt) return fail(HTTP_STATUS.notFound, messages.delegationMissing, path);
    delegation.endedAt = new Date().toISOString();
    return ok(HTTP_STATUS.ok, { id: delegation.id });
});

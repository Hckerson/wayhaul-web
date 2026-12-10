import { APPROVER_ROLES } from "@/lib/approvals/constants";
import { hasAnyRole } from "@/lib/auth/roles";
import type { ApprovalRequestDto, MoneyDto } from "@/lib/contract/schemas";
import { MOCK_SCORECARDS } from "@/lib/data/mocks/bids";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { CURRENCY } from "@/lib/loads/constants";
import { approvalStore } from "@/lib/mocks/approval-store";
import { bidStore } from "@/lib/mocks/bid-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { moneyOf } from "@/lib/mocks/load-views";
import { mockStore } from "@/lib/mocks/store";
import type { MockApproval, MockLoad, MockUser } from "@/lib/types";

const userBy = (email: string): MockUser | undefined => [...mockStore().users.values()].find((user) => user.email === email);

export const decides = (caller: MockCaller, organisation: string) => !caller.staff && caller.organisation === organisation && hasAnyRole(caller.user.roles, APPROVER_ROLES);

export const away = (email: string, now: number) =>
    [...approvalStore().delegations.values()].find((delegation) => delegation.delegator === email && !delegation.endedAt && Date.parse(delegation.from) <= now && Date.parse(delegation.to) > now) ?? null;

export const decidersFor = (organisation: string, requester: string, now: number) => {
    const store = mockStore();
    return [...store.users.values()]
        .filter((user) => user.email !== requester && store.memberships.get(user.email) === organisation && hasAnyRole(user.roles, APPROVER_ROLES))
        .map((user) => {
            const cover = away(user.email, now);
            return cover ? (userBy(cover.delegate)?.name ?? user.name) : user.name;
        })
        .filter((name, index, names) => names.indexOf(name) === index);
};

export const laneKey = (load: MockLoad) => `${load.stops[0].facility}>${load.stops[load.stops.length - 1].facility}`;

const amountOf = (request: MockApproval, load: MockLoad): MoneyDto => {
    const shipper = moneyOf(load.charges, "shipper");
    return request.type === "post" && shipper.totalCents === request.amountCents
        ? shipper
        : { totalCents: request.amountCents, currency: CURRENCY, pending: false, parts: [{ kind: "linehaul", amountCents: request.amountCents, status: "agreed" }] };
};

export const visible = (caller: MockCaller, request: MockApproval) => caller.organisation === request.organisation && (decides(caller, request.organisation) || caller.user.email === request.requester);

export const toApproval = (request: MockApproval, caller: MockCaller, now: number): ApprovalRequestDto | null => {
    const load = freightStore().loads.get(request.loadId);
    if (!load) return null;
    const first = MOCK_FACILITIES[load.stops[0].facility];
    const last = MOCK_FACILITIES[load.stops[load.stops.length - 1].facility];
    const bid = request.bidId ? bidStore().get(request.bidId) : undefined;
    const requester = userBy(request.requester);
    const mine = caller.user.email === request.requester;
    return {
        id: request.id,
        type: request.type,
        status: request.status,
        loadId: request.loadId,
        bidId: request.bidId,
        amendmentId: request.amendmentId,
        subject: {
            origin: { city: first.city, region: first.region },
            destination: { city: last.city, region: last.region },
            pickupStart: load.stops[0].windowStart,
            timeZone: first.timeZone,
            equipment: load.equipment,
            commodity: load.commodity,
            loadStatus: load.status,
            carrier: bid ? { id: bid.carrier, name: MOCK_ORGANISATIONS[bid.carrier]?.name ?? bid.carrier } : null,
            scorecard: bid ? (MOCK_SCORECARDS[bid.carrier] ?? null) : null,
        },
        requester: { id: requester?.id ?? request.requester, name: requester?.name ?? request.requester },
        amount: amountOf(request, load),
        limitCents: request.limitCents,
        deadline: request.deadline,
        note: request.note,
        version: request.version,
        createdAt: request.createdAt,
        decision: request.decision,
        canDecide: request.status === "pending" && !mine && decides(caller, request.organisation),
        mine,
        approvers: decidersFor(request.organisation, request.requester, now),
    };
};

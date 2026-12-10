import { nanoid } from "nanoid";
import { TIME_MS } from "@/lib/constants";
import { MOCK_APPROVALS } from "@/lib/data/mocks/approvals";
import { bidStore } from "@/lib/mocks/bid-store";
import { freightStore } from "@/lib/mocks/freight-store";
import { moneyOf } from "@/lib/mocks/load-views";
import type { LoadQuoteDto, PostLoadRequestDto } from "@/lib/contract/schemas";
import type { MockApproval, MockApprovalSpec, MockDelegation, MockLoad, RaiseApproval } from "@/lib/types";

interface ApprovalStore {
    requests: Map<string, MockApproval>;
    delegations: Map<string, MockDelegation>;
    seeded: Set<string>;
}

const holder = globalThis as typeof globalThis & { haulrApprovals?: ApprovalStore };

const iso = (instant: number) => new Date(instant).toISOString();

const requestFrom = (spec: MockApprovalSpec, now: number): MockApproval | null => {
    const load = freightStore().loads.get(spec.loadId);
    if (!load) return null;
    const bid = spec.bidId ? bidStore().get(spec.bidId) : undefined;
    const { decided } = spec;
    return {
        id: spec.id,
        type: spec.type,
        status: spec.status ?? "pending",
        organisation: spec.organisation,
        loadId: spec.loadId,
        bidId: spec.bidId ?? null,
        amendmentId: spec.amendmentId ?? null,
        requester: spec.requester,
        amountCents: spec.amountCents ?? moneyOf(load.charges, "shipper").totalCents,
        limitCents: spec.limitCents,
        deadline: bid?.expiresAt ?? iso(now + spec.deadlineHours * TIME_MS.hour),
        note: spec.note ?? null,
        strategy: spec.strategy ?? null,
        version: 1,
        createdAt: iso(now - spec.ageHours * TIME_MS.hour),
        decision: decided ? { decision: decided.decision, by: decided.by, at: iso(now - decided.hoursAgo * TIME_MS.hour), reason: decided.reason, outcome: decided.outcome } : null,
        keys: [],
    };
};

export const approvalStore = () => {
    const store = (holder.haulrApprovals ??= { requests: new Map(), delegations: new Map(), seeded: new Set() });
    const now = new Date().getTime();
    MOCK_APPROVALS.filter(({ id }) => !store.seeded.has(id)).forEach((spec) => {
        store.seeded.add(spec.id);
        const request = requestFrom(spec, now);
        if (request) store.requests.set(request.id, request);
    });
    return store;
};

export const raiseApproval = (input: RaiseApproval): MockApproval => {
    const request: MockApproval = {
        id: `apr_${nanoid()}`,
        status: "pending",
        bidId: null,
        amendmentId: null,
        note: null,
        strategy: null,
        version: 1,
        createdAt: new Date().toISOString(),
        decision: null,
        keys: [],
        ...input,
    };
    approvalStore().requests.set(request.id, request);
    return request;
};

export const approvalFor = (subject: Partial<Pick<MockApproval, "loadId" | "bidId" | "amendmentId">>) =>
    [...approvalStore().requests.values()]
        .filter((request) => (!subject.amendmentId || request.amendmentId === subject.amendmentId) && (!subject.bidId || request.bidId === subject.bidId) && (!subject.loadId || request.loadId === subject.loadId))
        .at(-1) ?? null;

export const raisePost = (load: MockLoad, requester: string, quote: LoadQuoteDto, { note, strategy }: Pick<PostLoadRequestDto, "note" | "strategy">) =>
    raiseApproval({
        type: "post",
        organisation: load.shipper,
        loadId: load.id,
        requester,
        amountCents: quote.price.totalCents,
        limitCents: quote.approval.limitCents ?? 0,
        deadline: quote.validUntil,
        note,
        strategy,
    });

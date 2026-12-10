import { amendmentCompleter } from "@/lib/mocks/amendment-approval";
import { bidStore } from "@/lib/mocks/bid-store";
import { award, settle } from "@/lib/mocks/bid-views";
import { recordEvent, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { startTender } from "@/lib/mocks/tender-progress";
import type { ApprovalOutcome, ApprovalType, LoadStatus, MockApproval } from "@/lib/types";

export interface ApprovalCompleter {
    changes: boolean;
    live: (request: MockApproval, now: number) => boolean;
    approve: (request: MockApproval, caller: MockCaller, key: string) => ApprovalOutcome;
    reject: (request: MockApproval, caller: MockCaller, reason: string | null, changes: boolean, key: string) => ApprovalOutcome;
}

const loadOf = (request: MockApproval) => freightStore().loads.get(request.loadId);
const bidOf = (request: MockApproval) => (request.bidId ? bidStore().get(request.bidId) : undefined);
const valid = (request: MockApproval, now: number) => Date.parse(request.deadline) > now;

const move = (request: MockApproval, caller: MockCaller, to: LoadStatus, reason: string | null) => {
    const load = loadOf(request);
    if (!load || load.status !== "PendingApproval") return false;
    Object.assign(load, { status: to, version: load.version + 1, updatedAt: new Date().toISOString(), updatedBy: caller.user.name });
    recordEvent(load.id, caller, { type: "statusChanged", category: "status", fromStatus: "PendingApproval", toStatus: to, reason });
    return true;
};

const post: ApprovalCompleter = {
    changes: true,
    live: (request, now) => loadOf(request)?.status === "PendingApproval" && valid(request, now),
    approve: (request, caller) => {
        const load = loadOf(request);
        if (!load || !move(request, caller, "Posted", null)) return "failed";
        startTender(load, request.strategy ?? "openMarket", new Date().getTime());
        return "posted";
    },
    reject: (request, caller, reason, changes) => (move(request, caller, "Draft", reason) ? (changes ? "changesRequested" : "returned") : "failed"),
};

const bid: ApprovalCompleter = {
    changes: false,
    live: (request, now) => {
        const found = bidOf(request);
        return found?.state === "PendingApproval" && loadOf(request)?.status === "Posted" && valid(request, now);
    },
    approve: (request, caller, key) => {
        const found = bidOf(request);
        const load = loadOf(request);
        if (!found || !load) return "failed";
        award(found, load, caller, key);
        return "accepted";
    },
    reject: (request, caller, reason, _changes, key) => {
        const found = bidOf(request);
        if (!found) return "failed";
        settle(found, "Submitted", caller.user.name, key);
        Object.assign(found, { reason, requestedBy: null, approvalId: null });
        return "reopened";
    },
};

export const APPROVAL_COMPLETERS: Partial<Record<ApprovalType, ApprovalCompleter>> = { post, bid, amendment: amendmentCompleter };

export const lapse = (request: MockApproval, now: number) => {
    const completer = APPROVAL_COMPLETERS[request.type];
    if (request.status !== "pending" || !completer || completer.live(request, now)) return;
    const expired = !valid(request, now);
    Object.assign(request, { status: expired ? "expired" : "withdrawn", version: request.version + 1 });
    const load = loadOf(request);
    if (expired && request.type === "post" && load?.status === "PendingApproval") {
        Object.assign(load, { status: "Draft", version: load.version + 1, updatedAt: new Date(now).toISOString() });
    }
};

import type { ApprovalCompleter } from "@/lib/mocks/approval-completers";
import { amendments } from "@/lib/mocks/amendment-store";
import { freeze } from "@/lib/mocks/amendment-views";
import { freightStore } from "@/lib/mocks/freight-store";
import type { MockApproval } from "@/lib/types";

const pendingOf = ({ amendmentId }: MockApproval) => {
    const amendment = amendmentId ? amendments().get(amendmentId) : undefined;
    return amendment?.status === "pendingApproval" ? amendment : null;
};

export const amendmentCompleter: ApprovalCompleter = {
    changes: false,
    live: (request, now) => {
        const amendment = pendingOf(request);
        return amendment !== null && amendment.respondBy > now;
    },
    approve: (request) => {
        const amendment = pendingOf(request);
        if (!amendment) return "withdrawn";
        amendment.status = "open";
        return "opened";
    },
    reject: (request, caller, reason) => {
        const amendment = pendingOf(request);
        const load = amendment ? freightStore().loads.get(amendment.loadId) : undefined;
        if (!amendment || !load) return "withdrawn";
        freeze(amendment, load);
        amendment.status = "withdrawn";
        amendment.decision = { outcome: "withdrawn", byName: caller.user.name, at: new Date().toISOString(), reason, cancelledLoad: false, signerName: null };
        return "withdrawn";
    },
};

import { APPROVER_ROLES } from "@/lib/approvals/constants";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { TIME_MS } from "@/lib/constants";
import { invoiceIdOf } from "@/lib/billing/constants";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { amendments, statusOf } from "@/lib/mocks/amendment-store";
import { approvalStore } from "@/lib/mocks/approval-store";
import { bidStore } from "@/lib/mocks/bid-store";
import { freightStore } from "@/lib/mocks/freight-store";
import { issuedAt } from "@/lib/mocks/invoice-store";
import { membersOf, notify, userIdOf } from "@/lib/mocks/notify";
import { offersTo } from "@/lib/mocks/tender-progress";
import type { LoadStatus, RoleKey } from "@/lib/types";

const DESK: readonly RoleKey[] = ["carrier.dispatcher", "carrier.admin"];
const AWAITING_PAYMENT: readonly LoadStatus[] = ["Invoiced", "Disputed"];
const FRESH_INVOICE_MS = 2 * TIME_MS.day;
const once = (key: string) => ({ id: (userId: string) => `ntf_${key}_${userId}` });

const tenders = (now: number) =>
    Object.entries(MOCK_ORGANISATIONS)
        .filter(([, organisation]) => organisation.side === "carrier")
        .forEach(([carrier]) => offersTo(carrier, now).forEach(({ load }) => notify(membersOf(carrier, DESK), "tenderOffered", { loadId: load.id }, { ...once(`tender_${load.id}`), at: now })));

const bids = (now: number) =>
    [...bidStore().values()].forEach((bid) => {
        if (bid.state !== "Accepted" && bid.state !== "Declined") return;
        notify(membersOf(bid.carrier, DESK), bid.state === "Accepted" ? "bidAccepted" : "bidDeclined", { loadId: bid.loadId }, { ...once(`bid_${bid.id}`), at: now });
    });

const approvals = () =>
    [...approvalStore().requests.values()].forEach((request) => {
        const requester = userIdOf(request.requester);
        const subject = { loadId: request.loadId, approvalId: request.id };
        const approvers = membersOf(request.organisation, APPROVER_ROLES).filter((userId) => userId !== requester);
        notify(approvers, "approvalRequested", subject, { ...once(`apr_${request.id}`), at: Date.parse(request.createdAt) });
        if (request.decision) notify([requester], "approvalDecided", subject, { ...once(`aprd_${request.id}`), at: Date.parse(request.decision.at) });
    });

const changes = (now: number) =>
    [...amendments().values()].forEach((amendment) => {
        const load = freightStore().loads.get(amendment.loadId);
        if (!load) return;
        const status = statusOf(amendment, now);
        const subject = { loadId: load.id, amendmentId: amendment.id };
        const carrier = membersOf(load.carrier, DESK);
        if (status === "open") notify(carrier, "amendmentProposed", subject, { ...once(`amd_${amendment.id}_v${amendment.version}`), at: amendment.revisedAt ?? amendment.proposedAt });
        if (status === "lapsed") notify([amendment.proposer, ...carrier], "amendmentLapsed", subject, { ...once(`amdl_${amendment.id}`), at: amendment.respondBy });
        if (amendment.decision) {
            const told = amendment.decision.outcome === "withdrawn" ? carrier : [amendment.proposer];
            notify(told, "amendmentAnswered", subject, { ...once(`amda_${amendment.id}`), at: Date.parse(amendment.decision.at) });
        }
    });

const invoices = (now: number) =>
    [...freightStore().loads.values()]
        .filter((load) => AWAITING_PAYMENT.includes(load.status))
        .forEach((load) => {
            const at = issuedAt(load);
            notify(membersOf(load.shipper, CAPABILITY_ROLES.payInvoices), "invoiceIssued", { loadId: load.id, invoiceId: invoiceIdOf(load.id) }, { ...once(`inv_${load.id}`), at, read: now - at > FRESH_INVOICE_MS });
        });

export const syncNotifications = (now: number) => {
    tenders(now);
    bids(now);
    approvals();
    changes(now);
    invoices(now);
};

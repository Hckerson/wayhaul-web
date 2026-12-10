import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import type { AmendmentDto } from "@/lib/contract/schemas";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { CURRENCY } from "@/lib/loads/constants";
import { governingVersion, proposedStops, proposerOf, settle, statusOf, termsOf } from "@/lib/mocks/amendment-store";
import { approvalFor } from "@/lib/mocks/approval-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { moneyOf } from "@/lib/mocks/load-views";
import { mockStore } from "@/lib/mocks/store";
import type { AmendmentMoney, MockAmendment, MockAmendmentTerms, MockLoad } from "@/lib/types";

const OPERATIONS = ["internal.ops"] as const;

export const sideOf = (caller: MockCaller, load: MockLoad) => ({
    carrier: caller.side === "carrier" && hasAnyRole(caller.user.roles, ROLE_GROUPS.carrier) && load.carrier === caller.organisation,
    shipper: caller.side === "shipper" && hasAnyRole(caller.user.roles, ROLE_GROUPS.shipper) && load.shipper === caller.organisation,
    staff: caller.staff,
});

export const visibleTo = (caller: MockCaller, load: MockLoad, amendment: MockAmendment) => {
    const side = sideOf(caller, load);
    return side.shipper || side.staff || (side.carrier && amendment.status !== "pendingApproval");
};

export const moneyChange = (load: MockLoad, terms: MockAmendmentTerms): AmendmentMoney => {
    const shipper = moneyOf(load.charges, "shipper").totalCents;
    const carrier = moneyOf(load.charges, "carrier").totalCents;
    return { shipper: { beforeCents: shipper, afterCents: shipper + terms.shipperDeltaCents }, carrier: { beforeCents: carrier, afterCents: carrier + terms.carrierDeltaCents } };
};

export const freeze = (amendment: MockAmendment, load: MockLoad) => (amendment.frozen ??= { terms: termsOf(load, amendment.terms), money: moneyChange(load, amendment.terms) });

export const blockedReason = (amendment: MockAmendment, load: MockLoad, now: number): AmendmentDto["blockedReason"] => {
    if (amendment.respondBy <= now) return "deadlinePassed";
    const touched = proposedStops(load, amendment.terms).filter((stop) => {
        const current = load.stops.find((candidate) => candidate.id === stop.id);
        return current && (current.windowStart !== stop.windowStart || current.windowEnd !== stop.windowEnd);
    });
    return touched.some((stop) => load.stops.find((candidate) => candidate.id === stop.id)?.departedAt) ? "stopCompleted" : null;
};

const rateConfirmationId = (loadId: string, version: number) =>
    [...freightStore().documents.values()].find((document) => document.loadId === loadId && document.type === "rateConfirmation" && document.version === version)?.id ?? null;

export const toAmendment = (amendment: MockAmendment, load: MockLoad, caller: MockCaller, now: number): AmendmentDto => {
    settle(amendment, now);
    const side = sideOf(caller, load);
    const status = statusOf(amendment, now);
    const frozen = amendment.decision ? freeze(amendment, load) : null;
    const money = frozen?.money ?? moneyChange(load, amendment.terms);
    const proposer = proposerOf(amendment);
    const organisation = proposer ? mockStore().memberships.get(proposer.email) : undefined;
    const governing = governingVersion(load.id);
    const blocked = status === "open" || status === "lapsed" ? blockedReason(amendment, load, now) : null;
    return {
        id: amendment.id,
        loadId: load.id,
        status,
        material: amendment.material,
        proposedBy: proposer?.name ?? MOCK_ORGANISATIONS[load.shipper].name,
        proposerOrganisation: organisation ? MOCK_ORGANISATIONS[organisation].name : MOCK_ORGANISATIONS[load.shipper].name,
        proposedAt: new Date(amendment.proposedAt).toISOString(),
        respondBy: new Date(amendment.respondBy).toISOString(),
        version: amendment.version,
        revisedAt: amendment.revisedAt === null ? null : new Date(amendment.revisedAt).toISOString(),
        terms: frozen?.terms ?? termsOf(load, amendment.terms),
        currency: CURRENCY,
        shipperPrice: side.shipper || side.staff ? money.shipper : null,
        carrierPay: side.carrier || side.staff ? money.carrier : null,
        governingVersion: governing,
        proposedVersion: amendment.status === "accepted" ? governing : governing + 1,
        rateConfirmationId: rateConfirmationId(load.id, governing),
        decision: amendment.decision,
        approvalRequestId: side.carrier || status !== "pendingApproval" ? null : (approvalFor({ amendmentId: amendment.id })?.id ?? null),
        blockedReason: blocked,
        canDecide: side.carrier && status === "open",
        canWithdraw: (side.shipper || (side.staff && hasAnyRole(caller.user.roles, OPERATIONS))) && (status === "open" || status === "pendingApproval"),
    };
};

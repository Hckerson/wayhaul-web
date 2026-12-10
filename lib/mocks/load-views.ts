import { can } from "@/lib/auth/capabilities";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { assignmentDeadline } from "@/lib/fleet/time";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { CURRENCY, SUBTRACTIVE_CHARGES } from "@/lib/loads/constants";
import { etaOf, latestPosition } from "@/lib/mocks/fleet";
import { openAmendmentOf } from "@/lib/mocks/amendment-store";
import { fleetStore } from "@/lib/mocks/fleet-store";
import { freightStore } from "@/lib/mocks/freight-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { mockStore } from "@/lib/mocks/store";
import type { AmendmentSummaryDto, LoadAssignmentDto, LoadDto, LoadSummaryDto } from "@/lib/contract/schemas";
import { INVOICED_STATUSES, invoiceIdOf } from "@/lib/billing/constants";
import type { ChargeParty, MockCharge, MockLoad, MockStop } from "@/lib/types";

const DISPATCHED: readonly MockLoad["status"][] = ["Dispatched", "AtPickup", "InTransit", "AtDelivery", "Delivered", "PodVerified", "Invoiced", "Paid", "Closed"];

const assignmentOf = (load: MockLoad, { side, staff }: MockCaller): LoadAssignmentDto | null => {
    const truck = load.truck ? (fleetStore().trucks.get(load.truck) ?? fleetStore().retired.get(load.truck)) : undefined;
    const name = [...mockStore().users.values()].find((user) => user.id === load.driver)?.name;
    if (!truck || !name) return null;
    const party = staff || side === "carrier";
    if (!party && !DISPATCHED.includes(load.status)) return null;
    return {
        driverId: party ? load.driver : null,
        driverName: party ? name : name.split(" ")[0],
        truckId: party ? truck.id : null,
        truckUnit: truck.unit,
        trackingSource: load.trackingSource ?? "driverApp",
        assignedAt: load.assignedAt ?? load.updatedAt,
    };
};

const partyOf = (key: string) => ({ id: key, name: MOCK_ORGANISATIONS[key].name });

export const placeOf = (facility: string) => {
    const { name, line1, city, region, postalCode, latitude, longitude, timeZone } = MOCK_FACILITIES[facility];
    return { name, line1, city, region, postalCode, latitude, longitude, timeZone };
};

export const postedAt = (load: MockLoad) =>
    freightStore().events.filter((event) => event.loadId === load.id && event.toStatus === "Posted").at(-1)?.occurredAt ?? load.createdAt;

export const moneyOf = (charges: readonly MockCharge[], party: ChargeParty) => {
    const parts = charges.filter((charge) => charge.party === party).map(({ kind, amountCents, status }) => ({ kind, amountCents, status }));
    return {
        totalCents: parts.reduce((total, part) => total + (SUBTRACTIVE_CHARGES.includes(part.kind) ? -part.amountCents : part.amountCents), 0),
        currency: CURRENCY,
        pending: parts.some((part) => part.status !== "agreed"),
        parts,
    };
};

const cityOf = ({ type, windowStart, windowEnd, facility }: MockStop) => {
    const { city, region, timeZone } = MOCK_FACILITIES[facility];
    return { type, windowStart, windowEnd, city, region, timeZone };
};

export const toLoadDetail = (load: MockLoad, caller: MockCaller, now: number): LoadDto => ({
    id: load.id,
    status: load.status,
    version: load.version,
    equipment: load.equipment,
    commodity: load.commodity,
    weightLb: load.weightLb,
    pallets: load.pallets,
    tempMinF: load.tempMinF,
    tempMaxF: load.tempMaxF,
    hazmat: load.hazmat,
    poNumber: load.poNumber,
    bolNumber: load.bolNumber,
    shipper: partyOf(load.shipper),
    carrier: load.carrier ? partyOf(load.carrier) : null,
    eta: etaOf(load, now),
    stops: load.stops.map(({ facility, ...stop }) => ({ ...stop, facility: placeOf(facility) })),
    shipperPrice: can(caller.user.roles, "viewShipperPrice") ? moneyOf(load.charges, "shipper") : null,
    carrierPay: can(caller.user.roles, "viewCarrierPay") ? moneyOf(load.charges, "carrier") : null,
    assignment: assignmentOf(load, caller),
    invoiceId: INVOICED_STATUSES.includes(load.status) && can(caller.user.roles, "payInvoices") ? invoiceIdOf(load.id) : null,
    createdAt: load.createdAt,
    updatedAt: load.updatedAt,
    openAmendment: amendmentOf(load, caller, now),
});

const iso = (instant: number) => new Date(instant).toISOString();

const amendmentOf = (load: MockLoad, caller: MockCaller, now: number): AmendmentSummaryDto | null => {
    const open = openAmendmentOf(load.id, now);
    const stage = open?.status === "pendingApproval" ? "approval" : "carrier";
    if (!open || (stage === "approval" && !caller.staff && caller.side !== "shipper")) return null;
    return { id: open.id, respondBy: iso(open.respondBy), lapsed: open.respondBy <= now, stage };
};

const assignmentSummaryOf = (load: MockLoad, caller: MockCaller) => {
    const assigned = assignmentOf(load, caller);
    return assigned?.driverId ? { driverId: assigned.driverId, driverName: assigned.driverName, truckUnit: assigned.truckUnit } : null;
};

export const toLoadSummary = (load: MockLoad, caller: MockCaller, now: number): LoadSummaryDto => {
    const latest = latestPosition(load, now);
    return {
        id: load.id,
        status: load.status,
        equipment: load.equipment,
        shipper: partyOf(load.shipper),
        carrier: load.carrier ? partyOf(load.carrier) : null,
        origin: cityOf(load.stops[0]),
        destination: cityOf(load.stops[load.stops.length - 1]),
        eta: etaOf(load, now),
        lastPositionAt: latest?.recordedAt ?? null,
        lastPositionCity: latest?.city ?? null,
        importBatchId: load.importBatchId ?? null,
        updatedAt: load.updatedAt,
        assignment: assignmentSummaryOf(load, caller),
        assignBy: load.status === "Booked" && !load.driver ? iso(assignmentDeadline(load.stops[0].windowStart)) : null,
        carrierPayCents: can(caller.user.roles, "viewCarrierPay") && load.carrier ? moneyOf(load.charges, "carrier").totalCents : null,
        openAmendment: amendmentOf(load, caller, now),
    };
};

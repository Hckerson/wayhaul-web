import type { DriverContactDto, PositionDto } from "@/lib/contract/schemas";
import type { ExceptionAction, ExceptionSeverity, ExceptionType, LoadStatus, MockExceptionSeed } from "@/lib/types";

export const MOCK_EXCEPTION_RULES = { unassignedHours: 2, uncoveredHours: 24, lateHighMinutes: 120, riskPerHour: 3, riskMax: 100 } as const;

export const MOCK_SEVERITY_WEIGHT: Record<ExceptionSeverity, number> = { low: 10, medium: 35, high: 60, critical: 85 };

export const MOCK_ACTION_TYPES: Record<ExceptionAction, readonly ExceptionType[]> = {
    retender: ["unassigned", "trackingGap", "lateEta", "amendmentLapsed", "complianceChange"],
    approveDetention: ["detention"],
    cancel: ["uncovered", "unassigned", "carrierCancelled", "amendmentLapsed", "complianceChange"],
    hold: ["trackingGap", "lateEta", "unassigned", "uncovered", "carrierCancelled", "amendmentLapsed", "complianceChange"],
};

export const MOCK_ACTION_STATUSES: Record<ExceptionAction, readonly LoadStatus[]> = {
    retender: ["Booked", "Dispatched"],
    approveDetention: ["AtDelivery", "Delivered"],
    cancel: ["Posted", "Booked", "Dispatched"],
    hold: ["Posted", "Booked", "Dispatched", "AtPickup", "InTransit", "AtDelivery"],
};

export const MOCK_SHIPPER_CONTACTS: Readonly<Record<string, DriverContactDto>> = {
    northline: { name: "Priya Raman", phone: "+1 312 555 0110" },
    juniper: { name: "Lena Ortiz", phone: "+1 614 555 0133" },
    harbor: { name: "Owen Park", phone: "+1 206 555 0158" },
};

export const MOCK_EXCEPTION_TEXT = {
    system: "Haulr",
    lane: "{origin} → {destination}",
    rules: {
        trackingGap: "No location for {minutes} minutes; threshold {threshold}",
        lateEta: "ETA at {stop} is {minutes} minutes after the window closes; threshold 0",
        amendmentLapsed: "Change request {amendment} lapsed without an answer by the deadline",
        unassigned: "No driver {hours} h before pickup; threshold {threshold} h",
        uncovered: "Still uncovered {hours} h before pickup; threshold {threshold} h",
        quoteOverdue: "Custom quote request is {minutes} minutes past its {threshold} h deadline",
    },
    evidence: {
        position: "Last position {city}, reported {time} by {source}",
        eta: "Current ETA {time}, {confidence} confidence",
        window: "{stop} window {window}",
        amendment: "{proposer} asked for the change; the deadline was {time}",
        carrier: "Booked carrier {carrier}",
        noCarrier: "No carrier booked",
        requested: "Requested by {name} at {time}",
    },
    sources: { eld: "ELD", driverApp: "the driver app", mobileWeb: "mobile web", checkCall: "a check call" } satisfies Record<PositionDto["source"], string>,
    messages: {
        missing: "This exception was resolved or is not one of your types",
        empty: "The queue is clear",
        claimed: "Claimed by {name}",
        notOwner: "Only the owner can do this",
        forbidden: "Exceptions are worked by Haulr staff",
        stale: "This exception changed since you opened it",
        notOffered: "That action is not offered for this exception",
        moved: "The load moved on, so that action no longer applies",
        agent: "That agent can't work this exception type",
    },
} as const;

export const MOCK_EXCEPTION_SEEDS: readonly MockExceptionSeed[] = [
    {
        type: "detention",
        loadId: "HL-2PV7MW4R",
        severity: "medium",
        raisedHoursAgo: 1.2,
        rule: "Detention started: 3 h 10 min at the receiver; free time 2 h",
        evidence: ["Driver checked in at the receiver 3 h 10 min ago", "Carrier asks for $150.00 detention at the agreed $75.00 an hour"],
        detentionCents: 15_000,
    },
    {
        type: "carrierCancelled",
        loadId: "HL-7QJ5LC3W",
        severity: "high",
        raisedHoursAgo: 2.5,
        rule: "Carrier cancelled after booking; the load is back on the board with pickup inside 48 h",
        evidence: ["Granite Line Carriers cancelled: truck out of service", "Reliability penalty applied to Granite for 90 days"],
        detentionCents: null,
    },
    {
        type: "complianceChange",
        loadId: "HL-6NX2HV9T",
        severity: "high",
        raisedHoursAgo: 0.4,
        rule: "Booked carrier's cargo insurance lapsed; threshold any lapse on a booked load",
        evidence: ["Granite Line Carriers' cargo certificate expired today", "No replacement certificate on file"],
        detentionCents: null,
    },
];

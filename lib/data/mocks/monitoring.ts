import type { CarrierCompanyDto } from "@/lib/contract/schemas";
import type { MockCarrierSeed, MockCompanyDocumentSeed, MockMonitoringAck, MockMonitoringSeed, MockRegistryRecord, MockUser } from "@/lib/types";

const ALL_STEPS = ["authority", "company", "documents", "payout", "review"] as const;
const savedBy = (by: string) => Object.fromEntries(ALL_STEPS.map((step, index) => [step, { by, hoursAgo: 9000 - index * 8 }] as const));

const registry = (usdot: string, mc: string, legalName: string, address: MockRegistryRecord["address"]): MockRegistryRecord => ({
    usdot,
    mc,
    legalName,
    address,
    status: "active",
    authorityType: "common",
    registeredYearsAgo: 9,
    inactiveReason: null,
    owner: null,
});

export const MOCK_MONITORED_REGISTRY: Record<string, MockRegistryRecord> = {
    "2210984": registry("2210984", "MC-771204", "GRANITE LINE CARRIERS INC", { line1: "14 Quarry Ridge Rd", city: "St. Cloud", region: "MN", postalCode: "56301" }),
    "2398716": registry("2398716", "MC-804417", "BLUE MESA TRANSPORT LLC", { line1: "2200 Mesa Verde Blvd", city: "Grand Junction", region: "CO", postalCode: "81501" }),
};

const suspended = (by: string, usdot: string, reason: string, company: Omit<CarrierCompanyDto, "contacts">, email: string): MockCarrierSeed => ({
    saved: savedBy(by),
    usdot,
    company: { contacts: [{ name: by, email, phone: null }], ...company },
    signed: true,
    payout: { label: "Bank account", last4: usdot.slice(-4) },
    compliance: { status: "Suspended", reasons: [reason], expectedInHours: 0 },
});

export const MOCK_MONITORED_SEEDS: Record<string, MockCarrierSeed> = {
    granite: suspended(
        "Granite Line dispatch",
        "2210984",
        "Cargo insurance lapsed today. Upload a current certificate to be reinstated.",
        { fleetSize: 31, equipment: ["reefer", "dry-van"], regions: ["midwest"], lanes: ["St. Cloud, MN → Chicago, IL"] },
        "dispatch@graniteline.example",
    ),
    blueMesa: suspended(
        "Mara Quintero",
        "2398716",
        "Insurance lapsed 15 days ago and the renewal was rejected: auto liability is below the $1,000,000 minimum.",
        { fleetSize: 18, equipment: ["dry-van"], regions: ["mountain", "west"], lanes: ["Denver, CO → Phoenix, AZ"] },
        "dispatch@bluemesa.example",
    ),
};

export const MOCK_MONITORED_DOCUMENTS: Record<string, readonly MockCompanyDocumentSeed[]> = {
    granite: [
        { type: "insuranceCertificate", fileName: "granite-coi-2025.pdf", by: "Granite Line dispatch", ageDays: 365, expiresInDays: 0, liabilityCents: 100_000_000, cargoCents: 10_000_000, review: "accepted" },
        { type: "w9", fileName: "granite-w9.pdf", by: "Granite Line dispatch", ageDays: 365, review: "accepted" },
    ],
};

export const MOCK_MONITORING_SEEDS: readonly MockMonitoringSeed[] = [
    { organisation: "redrock", type: "outOfServiceOrder", detail: "Imminent hazard order after a failed compliance review", daysAgo: 12, source: "registry" },
    { organisation: "lowland", type: "safetyRatingChanged", detail: "Safety rating changed from Satisfactory to Conditional", daysAgo: 90, source: "registry" },
    { organisation: "quarry", type: "insuranceCancelled", detail: "Insurer filed a cancellation of the auto liability policy", daysAgo: 13, source: "insurer" },
];

export const MOCK_MONITORING_ACKS: readonly MockMonitoringAck[] = [
    { organisation: "quarry", type: "insuranceCancelled", byName: "Marcus Lee", hoursAgo: 300, note: "Carrier suspended; reinstatement waits on a new certificate." },
    { organisation: "lowland", type: "safetyRatingChanged", byName: "Marcus Lee", hoursAgo: 2000, note: "Conditional rating noted; reviewed at next vetting." },
];

export const MOCK_MONITORING_RIVAL = { organisation: "granite", type: "insuranceLapsed", byName: "Nadia Romero", note: "Confirmed with the insurer; exception raised for ops." } as const;

export const MOCK_MONITORING_OUTAGE_USER: MockUser = {
    id: "usr_compliance_outage",
    name: "Priya Nair",
    email: "compliance.outage@haulr.test",
    password: "hunter22",
    role: "ADMIN",
    roles: ["internal.compliance"],
    verified: true,
    mfa: false,
};

export const MOCK_MONITORING_TEXT = {
    forbidden: "Only compliance reviewers can see monitoring changes",
    missing: "No such monitoring change",
    acknowledgedMeanwhile: "{name} acknowledged this change meanwhile",
    lapsed: "Insurance certificate expired; no current certificate on file",
    expiring: "Insurance certificate expires in {days} days",
    rejected: "{document} rejected: {note}",
    outageHours: 3,
} as const;

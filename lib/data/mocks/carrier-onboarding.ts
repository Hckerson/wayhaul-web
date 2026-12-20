import type { CarrierCompanyDto } from "@/lib/contract/schemas";
import { MOCK_MONITORED_DOCUMENTS, MOCK_MONITORED_SEEDS, MOCK_MONITORING_OUTAGE_USER } from "@/lib/data/mocks/monitoring";
import { MOCK_VETTING_CARRIER_SEEDS, MOCK_VETTING_COMPANY_DOCUMENTS, MOCK_VETTING_MEMBERSHIPS, MOCK_VETTING_ORGANISATIONS, MOCK_VETTING_USERS } from "@/lib/data/mocks/carrier-vetting";
import type { MockCarrierSeed, MockCompanyDocumentSeed, MockOrganisation, MockUser } from "@/lib/types";

const carrierAdmin = (id: string, name: string, email: string): MockUser => ({
    id,
    name,
    email,
    password: "hunter22",
    role: "USER",
    roles: ["carrier.admin", "carrier.dispatcher"],
    verified: true,
    mfa: false,
});

export const MOCK_CARRIER_ONBOARDING_USERS: readonly MockUser[] = [
    carrierAdmin("usr_pinecrest", "Luis Ferreira", "new@pinecrestfreight.example"),
    carrierAdmin("usr_cedar", "Amara Osei", "resume@cedarridgetransport.example"),
    carrierAdmin("usr_ironwood", "Dale Whitaker", "rejected@ironwoodhaulers.example"),
    carrierAdmin("usr_summit", "Rosa Delgado", "review@summitlanelogistics.example"),
    carrierAdmin("usr_harrow", "Ken Mabry", "info@harrowtrucking.example"),
    carrierAdmin("usr_kestrel", "Ingrid Solberg", "conflict@kestrelcarriers.example"),
    carrierAdmin("usr_kestrel2", "Marco Bianchi", "marco@kestrelcarriers.example"),
    ...MOCK_VETTING_USERS,
    MOCK_MONITORING_OUTAGE_USER,
];

export const MOCK_CARRIER_ONBOARDING_ORGANISATIONS: Record<string, MockOrganisation> = {
    pinecrest: { name: "Pinecrest Freight", side: "carrier", sso: false },
    cedar: { name: "Cedar Ridge Transport", side: "carrier", sso: false },
    ironwood: { name: "Ironwood Haulers", side: "carrier", sso: false },
    summit: { name: "Summit Lane Logistics", side: "carrier", sso: false },
    harrow: { name: "Harrow Trucking", side: "carrier", sso: false },
    kestrel: { name: "Kestrel Carriers", side: "carrier", sso: false },
    ...MOCK_VETTING_ORGANISATIONS,
};

export const MOCK_CARRIER_ONBOARDING_MEMBERSHIPS: Record<string, string> = {
    "new@pinecrestfreight.example": "pinecrest",
    "resume@cedarridgetransport.example": "cedar",
    "rejected@ironwoodhaulers.example": "ironwood",
    "review@summitlanelogistics.example": "summit",
    "info@harrowtrucking.example": "harrow",
    "conflict@kestrelcarriers.example": "kestrel",
    "marco@kestrelcarriers.example": "kestrel",
    ...MOCK_VETTING_MEMBERSHIPS,
};

const fleetCompany: CarrierCompanyDto = {
    contacts: [{ name: "Dispatch desk", email: "dispatch@cedarridgetransport.example", phone: "+1 865 555 0130" }],
    fleetSize: 14,
    equipment: ["dry-van", "reefer"],
    lanes: ["Knoxville, TN → Atlanta, GA", "Nashville, TN → Chicago, IL"],
    regions: ["southeast", "midwest"],
};

const saved = (by: string, ...steps: (keyof MockCarrierSeed["saved"])[]) => Object.fromEntries(steps.map((step, index) => [step, { by, hoursAgo: 48 - index * 6 }]));

export const MOCK_CARRIER_SEEDS: Record<string, MockCarrierSeed> = {
    ...MOCK_VETTING_CARRIER_SEEDS,
    ...MOCK_MONITORED_SEEDS,
    pinecrest: { saved: {} },
    cedar: { saved: saved("Amara Osei", "authority", "company"), usdot: "3157204", company: fleetCompany },
    ironwood: {
        saved: saved("Dale Whitaker", "authority", "company"),
        usdot: "3022918",
        company: { ...fleetCompany, contacts: [{ name: "Dale Whitaker", email: "rejected@ironwoodhaulers.example", phone: null }], fleetSize: 3, equipment: ["flatbed"] },
        signed: true,
    },
    summit: {
        saved: saved("Rosa Delgado", "authority", "company", "documents", "payout", "review"),
        usdot: "2990451",
        company: { ...fleetCompany, fleetSize: 22, regions: ["mountain", "west"] },
        signed: true,
        payout: { label: "Bank account", last4: "6021" },
        compliance: { status: "PendingReview", reasons: [], expectedInHours: 20 },
    },
    harrow: {
        saved: saved("Ken Mabry", "authority", "company", "documents", "payout", "review"),
        usdot: "3088123",
        company: { ...fleetCompany, fleetSize: 6, regions: ["south"] },
        signed: true,
        payout: { label: "Bank account", last4: "4410" },
        compliance: {
            status: "InfoRequested",
            reasons: ["Your W-9 is unsigned. Upload a signed W-9 dated within the last 12 months."],
            outstanding: [{ key: "w9", step: "documents", reason: "Unsigned W-9" }],
            expectedInHours: 30,
        },
    },
    kestrel: {
        saved: saved("Ingrid Solberg", "authority"),
        usdot: "3201877",
        rival: { by: "Marco Bianchi", company: { ...fleetCompany, contacts: [{ name: "Marco Bianchi", email: "marco@kestrelcarriers.example", phone: null }], fleetSize: 9, regions: ["west"] } },
    },
};

export const MOCK_ONBOARDING_COMPANY_DOCUMENTS: Record<string, readonly MockCompanyDocumentSeed[]> = {
    ...MOCK_VETTING_COMPANY_DOCUMENTS,
    ...MOCK_MONITORED_DOCUMENTS,
    cedar: [{ type: "insuranceCertificate", fileName: "cedar-ridge-coi-2026.pdf", by: "Amara Osei", ageDays: 1, expiresInDays: 330, liabilityCents: 100_000_000, cargoCents: 10_000_000, review: "accepted" }],
    ironwood: [
        {
            type: "insuranceCertificate",
            fileName: "ironwood-coi.pdf",
            by: "Dale Whitaker",
            ageDays: 1,
            expiresInDays: 300,
            liabilityCents: 75_000_000,
            cargoCents: 10_000_000,
            review: "rejected",
            reason: "belowMinimum",
            note: "Auto liability is $750,000; the minimum is $1,000,000.",
        },
        { type: "w9", fileName: "ironwood-w9.pdf", by: "Dale Whitaker", ageDays: 1, review: "accepted" },
    ],
    summit: [
        { type: "insuranceCertificate", fileName: "summit-coi.pdf", by: "Rosa Delgado", ageDays: 2, expiresInDays: 340, liabilityCents: 100_000_000, cargoCents: 10_000_000, review: "accepted" },
        { type: "w9", fileName: "summit-w9.pdf", by: "Rosa Delgado", ageDays: 2, review: "accepted" },
    ],
    harrow: [
        { type: "insuranceCertificate", fileName: "harrow-coi.pdf", by: "Ken Mabry", ageDays: 3, expiresInDays: 320, liabilityCents: 100_000_000, cargoCents: 10_000_000, review: "accepted" },
        { type: "w9", fileName: "harrow-w9.jpg", by: "Ken Mabry", ageDays: 3, review: "accepted" },
    ],
};

export const MOCK_CARRIER_REVIEW = { expectedHours: 24, signerIp: "203.0.113.24", agreementBytes: 148_000 } as const;

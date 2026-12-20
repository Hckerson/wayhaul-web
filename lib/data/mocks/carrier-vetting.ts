import type { CarrierCompanyDto } from "@/lib/contract/schemas";
import type { MockCarrierSeed, MockCompanyDocumentSeed, MockOrganisation, MockRegistryRecord, MockUser } from "@/lib/types";

interface VettingCarrier {
    name: string;
    legalName: string;
    usdot: string;
    mc: string;
    admin: { id: string; name: string; email: string };
    address: MockRegistryRecord["address"];
    company: Pick<CarrierCompanyDto, "fleetSize" | "equipment" | "regions" | "lanes">;
    status: NonNullable<MockCarrierSeed["compliance"]>["status"];
    reasons?: string[];
    liabilityCents?: number;
}

const CARRIERS: Record<string, VettingCarrier> = {
    redrock: {
        name: "Red Rock Freight",
        legalName: "RED ROCK FREIGHT LLC",
        usdot: "3310442",
        mc: "MC-1180244",
        admin: { id: "usr_redrock", name: "Wade Hollis", email: "admin@redrockfreight.example" },
        address: { line1: "61 Mesa Dr", city: "Albuquerque", region: "NM", postalCode: "87102" },
        company: { fleetSize: 11, equipment: ["flatbed"], regions: ["mountain", "south"], lanes: ["Albuquerque, NM → Phoenix, AZ"] },
        status: "PendingReview",
    },
    lowland: {
        name: "Lowland Express",
        legalName: "LOWLAND EXPRESS INC",
        usdot: "3298015",
        mc: "MC-1172310",
        admin: { id: "usr_lowland", name: "Joy Agbaje", email: "admin@lowlandexpress.example" },
        address: { line1: "2 Levee Rd", city: "Baton Rouge", region: "LA", postalCode: "70802" },
        company: { fleetSize: 8, equipment: ["dry-van"], regions: ["south", "southeast"], lanes: ["Baton Rouge, LA → Houston, TX"] },
        status: "PendingReview",
    },
    copperline: {
        name: "Copperline Transport",
        legalName: "COPPERLINE TRANSPORT CO",
        usdot: "3274590",
        mc: "MC-1160087",
        admin: { id: "usr_copperline", name: "Victor Lane", email: "admin@copperline-transport.example" },
        address: { line1: "700 Smelter Way", city: "Butte", region: "MT", postalCode: "59701" },
        company: { fleetSize: 40, equipment: ["dry-van", "reefer"], regions: ["mountain", "west", "midwest"], lanes: ["Butte, MT → Seattle, WA"] },
        status: "PendingReview",
    },
    foxglove: {
        name: "Foxglove Carriers",
        legalName: "FOXGLOVE CARRIERS LLC",
        usdot: "3255128",
        mc: "MC-1151902",
        admin: { id: "usr_foxglove", name: "Ellen Marsh", email: "admin@foxglovecarriers.example" },
        address: { line1: "15 Orchard St", city: "Hood River", region: "OR", postalCode: "97031" },
        company: { fleetSize: 5, equipment: ["reefer"], regions: ["west"], lanes: ["Hood River, OR → Sacramento, CA"] },
        status: "PendingReview",
    },
    talon: {
        name: "Talon Logistics",
        legalName: "TALON LOGISTICS INC",
        usdot: "3240777",
        mc: "MC-1143365",
        admin: { id: "usr_talon", name: "Omar Haddad", email: "admin@talonlogistics.example" },
        address: { line1: "400 Aviation Blvd", city: "Wichita", region: "KS", postalCode: "67209" },
        company: { fleetSize: 17, equipment: ["dry-van", "flatbed"], regions: ["midwest"], lanes: ["Wichita, KS → Kansas City, MO"] },
        status: "PendingReview",
    },
    quarry: {
        name: "Quarry Road Haulage",
        legalName: "QUARRY ROAD HAULAGE LLC",
        usdot: "3102266",
        mc: "MC-1075519",
        admin: { id: "usr_quarry", name: "Bea Lindqvist", email: "admin@quarryroad.example" },
        address: { line1: "3 Gravel Pit Rd", city: "Duluth", region: "MN", postalCode: "55802" },
        company: { fleetSize: 9, equipment: ["flatbed"], regions: ["midwest"], lanes: ["Duluth, MN → Minneapolis, MN"] },
        status: "Suspended",
        reasons: ["Auto liability lapsed on 1 December 2026; upload a current certificate to be reinstated."],
        liabilityCents: 100_000_000,
    },
};

const entries = Object.entries(CARRIERS);

export const MOCK_VETTING_USERS: readonly MockUser[] = entries.map(([, carrier]): MockUser => ({
    ...carrier.admin,
    password: "hunter22",
    role: "USER",
    roles: ["carrier.admin", "carrier.dispatcher"],
    verified: true,
    mfa: false,
}));

export const MOCK_VETTING_ORGANISATIONS: Record<string, MockOrganisation> = Object.fromEntries(entries.map(([key, carrier]) => [key, { name: carrier.name, side: "carrier", sso: false }] as const));

export const MOCK_VETTING_MEMBERSHIPS: Record<string, string> = Object.fromEntries(entries.map(([key, carrier]) => [carrier.admin.email, key] as const));

export const MOCK_VETTING_REGISTRY: Record<string, MockRegistryRecord> = Object.fromEntries(
    entries.map(
        ([, carrier]) =>
            [
                carrier.usdot,
                { usdot: carrier.usdot, mc: carrier.mc, legalName: carrier.legalName, address: carrier.address, status: "active", authorityType: "common", registeredYearsAgo: 4, inactiveReason: null, owner: null },
            ] as const,
    ),
);

const ALL_STEPS = ["authority", "company", "documents", "payout", "review"] as const;
const savedBy = (by: string) => Object.fromEntries(ALL_STEPS.map((step, index) => [step, { by, hoursAgo: 60 - index * 8 }] as const));

const SLA_HOURS: Record<string, number> = { talon: -2, lowland: 3 };

const seedOf = (key: string, carrier: VettingCarrier): MockCarrierSeed => ({
    saved: savedBy(carrier.admin.name),
    usdot: carrier.usdot,
    company: { contacts: [{ name: carrier.admin.name, email: carrier.admin.email, phone: null }], ...carrier.company },
    signed: true,
    payout: { label: "Bank account", last4: carrier.usdot.slice(-4) },
    compliance: { status: carrier.status, reasons: carrier.reasons ?? [], expectedInHours: SLA_HOURS[key] ?? 16 },
});

export const MOCK_VETTING_CARRIER_SEEDS: Record<string, MockCarrierSeed> = {
    ...Object.fromEntries(entries.map(([key, carrier]) => [key, seedOf(key, carrier)] as const)),
    ridgeway: {
        saved: savedBy("Ray Okoro"),
        usdot: "1234567",
        company: { contacts: [{ name: "Ray Okoro", email: "ray@ridgeway.example", phone: null }], fleetSize: 24, equipment: ["dry-van", "reefer"], regions: ["midwest", "south"], lanes: ["Chicago, IL → Dallas, TX"] },
        signed: true,
        payout: { label: "Bank account", last4: "4567" },
        compliance: { status: "Approved", reasons: [], expectedInHours: 0 },
    },
};

const documentsOf = (key: string, carrier: VettingCarrier): MockCompanyDocumentSeed[] => [
    {
        type: "insuranceCertificate",
        fileName: `${key}-coi-2026.pdf`,
        by: carrier.admin.name,
        ageDays: key === "quarry" ? 200 : 2,
        expiresInDays: key === "quarry" ? -13 : 330,
        liabilityCents: carrier.liabilityCents ?? 100_000_000,
        cargoCents: 10_000_000,
        review: "accepted",
    },
    { type: "w9", fileName: `${key}-w9.pdf`, by: carrier.admin.name, ageDays: 2, review: "accepted" },
];

export const MOCK_VETTING_COMPANY_DOCUMENTS: Record<string, readonly MockCompanyDocumentSeed[]> = Object.fromEntries(entries.map(([key, carrier]) => [key, documentsOf(key, carrier)] as const));

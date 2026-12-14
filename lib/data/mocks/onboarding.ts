import type { ShipperCompanyDto } from "@/lib/contract/schemas";
import type { MockOnboardingSeed, MockOrganisation, MockUser } from "@/lib/types";

const shipperAdmin = (id: string, name: string, email: string): MockUser => ({
    id,
    name,
    email,
    password: "hunter22",
    role: "USER",
    roles: ["shipper.admin", "shipper.member"],
    verified: true,
    mfa: false,
});

export const MOCK_ONBOARDING_USERS: readonly MockUser[] = [
    shipperAdmin("usr_cobalt", "Elena Varga", "resume@cobaltsupply.example"),
    shipperAdmin("usr_saltire", "Hamish Reid", "declined@saltirehome.example"),
    shipperAdmin("usr_tamarack", "Grace Whitfield", "creditdown@tamarackfoods.example"),
    shipperAdmin("usr_meridian", "Omar Haddad", "held@meridiantrade.example"),
    shipperAdmin("usr_larkspur", "Ruth Calloway", "conflict@larkspurbrands.example"),
    shipperAdmin("usr_larkspur2", "Owen Pike", "owen@larkspurbrands.example"),
];

export const MOCK_ONBOARDING_ORGANISATIONS: Record<string, MockOrganisation> = {
    cobalt: { name: "Cobalt Supply Co.", side: "shipper", sso: false },
    saltire: { name: "Saltire Home", side: "shipper", sso: false },
    tamarack: { name: "Tamarack Foods", side: "shipper", sso: false },
    meridian: { name: "Meridian Trade Group", side: "shipper", sso: false },
    larkspur: { name: "Larkspur Brands", side: "shipper", sso: false },
};

export const MOCK_ONBOARDING_MEMBERSHIPS: Record<string, string> = {
    "resume@cobaltsupply.example": "cobalt",
    "declined@saltirehome.example": "saltire",
    "creditdown@tamarackfoods.example": "tamarack",
    "held@meridiantrade.example": "meridian",
    "conflict@larkspurbrands.example": "larkspur",
    "owen@larkspurbrands.example": "larkspur",
};

const cobaltCompany: ShipperCompanyDto = {
    legalName: "Cobalt Supply Company LLC",
    address: {
        line1: "2200 S Halsted St",
        city: "Chicago",
        region: "IL",
        postalCode: "60608",
    },
    taxIdLast4: "4417",
    lanes: ["Chicago, IL → Dallas, TX", "Chicago, IL → Atlanta, GA"],
    volumeBand: "from10to50",
    equipment: ["dry-van"],
};

export const MOCK_ONBOARDING_SEEDS: Record<string, MockOnboardingSeed> = {
    juniper: { saved: {} },
    cobalt: {
        saved: {
            company: { by: "Elena Varga", hoursAgo: 30 },
            billing: { by: "Elena Varga", hoursAgo: 29 },
        },
        company: cobaltCompany,
        contacts: [
            {
                name: "Accounts payable",
                email: "ap@cobaltsupply.example",
                phone: "+1 312 555 0190",
            },
        ],
        option: "terms",
        credit: {
            status: "approved",
            termsDays: 30,
            limitCents: 25_000_000,
            reason: null,
        },
    },
    saltire: { saved: {}, outcome: "declined" },
    tamarack: { saved: {}, outcome: "unavailable" },
    meridian: { saved: {}, screening: "review" },
    larkspur: {
        saved: {},
        rival: {
            by: "Owen Pike",
            company: {
                legalName: "Larkspur Brands, Inc.",
                address: {
                    line1: "88 Commerce Way",
                    city: "Columbus",
                    region: "OH",
                    postalCode: "43215",
                },
                taxIdLast4: "9021",
                lanes: ["Columbus, OH → Atlanta, GA"],
                volumeBand: "from50to200",
                equipment: ["dry-van", "reefer"],
            },
        },
    },
};

export const MOCK_CREDIT = {
    declineReason: "Not enough trading history to set a credit limit yet",
    approved: { termsDays: 30, limitCents: 10_000_000 },
    decisionMs: 6_000,
    screeningHours: 24,
    invitesPerHour: 5,
} as const;

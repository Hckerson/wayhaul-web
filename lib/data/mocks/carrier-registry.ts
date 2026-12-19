import { MOCK_VETTING_REGISTRY } from "@/lib/data/mocks/carrier-vetting";
import { MOCK_MONITORED_REGISTRY } from "@/lib/data/mocks/monitoring";
import type { MockRegistryRecord } from "@/lib/types";

const address = (line1: string, city: string, region: string, postalCode: string) => ({ line1, city, region, postalCode });
const record = (usdot: string, mc: string, legalName: string, place: MockRegistryRecord["address"], owner: string | null = null): MockRegistryRecord => ({
    usdot,
    mc,
    legalName,
    address: place,
    status: "active",
    authorityType: "common",
    registeredYearsAgo: 6,
    inactiveReason: null,
    owner,
});

export const MOCK_REGISTRY: Record<string, MockRegistryRecord> = {
    ...MOCK_VETTING_REGISTRY,
    ...MOCK_MONITORED_REGISTRY,
    "2841735": record("2841735", "MC-982211", "PINECREST FREIGHT LLC", address("410 Rail Yard Rd", "Joliet", "IL", "60436")),
    "3157204": record("3157204", "MC-1104388", "CEDAR RIDGE TRANSPORT INC", address("77 Quarry Ln", "Knoxville", "TN", "37902")),
    "3022918": record("3022918", "MC-1047720", "IRONWOOD HAULERS LLC", address("1900 Foundry Ave", "Gary", "IN", "46402")),
    "2990451": record("2990451", "MC-1031902", "SUMMIT LANE LOGISTICS LLC", address("5 Summit Pkwy", "Denver", "CO", "80216")),
    "3088123": record("3088123", "MC-1066540", "HARROW TRUCKING CO", address("320 Mill St", "Lubbock", "TX", "79401")),
    "3201877": record("3201877", "MC-1121093", "KESTREL CARRIERS INC", address("12 Harbor Rd", "Tacoma", "WA", "98421")),
    "1234567": record("1234567", "MC-456789", "RIDGEWAY HAULAGE LLC", address("88 Depot St", "Chicago", "IL", "60609"), "ridgeway"),
    "3000001": {
        ...record("3000001", "MC-1000001", "DORMANT ROUTES LLC", address("9 Fallow Rd", "Tulsa", "OK", "74103")),
        status: "inactive",
        inactiveReason: "Operating authority revoked on 2 September 2026 for lapsed insurance filing",
    },
};

export const MOCK_REGISTRY_SCENARIOS = { notFound: "0000000", down: "9999999", busy: "8888888", retryAfter: 90 } as const;

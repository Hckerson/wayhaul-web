import { MOCK_DRIVER_USERS } from "@/lib/data/mocks/drivers";
import type { MockScenario, MockUser } from "@/lib/types";

export const MOCK_USERS: readonly MockUser[] = [
    {
        id: "usr_dispatch",
        name: "Dana Okafor",
        email: "dispatch@northline.example",
        password: "hunter22",
        role: "USER",
        roles: ["shipper.admin", "shipper.member"],
        verified: true,
        mfa: false,
    },
    {
        id: "usr_juniper",
        name: "Priya Lindqvist",
        email: "admin@junipergoods.example",
        password: "hunter22",
        role: "USER",
        roles: ["shipper.admin", "shipper.member"],
        verified: true,
        mfa: false,
    },
    {
        id: "usr_fresh",
        name: "Kofi Mensah",
        email: "fresh@northline.example",
        password: "hunter22",
        role: "USER",
        roles: ["shipper.member"],
        verified: false,
        mfa: false,
    },
    {
        id: "usr_approver",
        name: "Mara Lindqvist",
        email: "approver@northline.example",
        password: "hunter22",
        role: "USER",
        roles: ["shipper.approver", "shipper.member"],
        verified: true,
        mfa: true,
    },
    {
        id: "usr_carrier",
        name: "Ray Okoro",
        email: "ray@ridgeway.example",
        password: "hunter22",
        role: "USER",
        roles: ["carrier.admin", "carrier.dispatcher"],
        verified: true,
        mfa: false,
    },
    {
        id: "usr_bluemesa",
        name: "Mara Quintero",
        email: "dispatch@bluemesa.example",
        password: "hunter22",
        role: "USER",
        roles: ["carrier.dispatcher"],
        verified: true,
        mfa: false,
    },
    {
        id: "usr_ridgeway_dispatch",
        name: "Dana Pruitt",
        email: "dispatch@ridgeway.example",
        password: "hunter22",
        role: "USER",
        roles: ["carrier.dispatcher"],
        verified: true,
        mfa: false,
    },
    {
        id: "usr_driver",
        name: "Ana Ruiz",
        email: "driver@ridgeway.example",
        password: "hunter22",
        role: "USER",
        roles: ["carrier.driver"],
        verified: true,
        mfa: false,
    },
    ...MOCK_DRIVER_USERS,
    {
        id: "usr_ops",
        name: "Theo Banks",
        email: "ops@haulr.test",
        password: "hunter22",
        role: "ADMIN",
        roles: ["internal.ops"],
        verified: true,
        mfa: false,
    },
    {
        id: "usr_finance",
        name: "Priya Shah",
        email: "finance@haulr.test",
        password: "hunter22",
        role: "ADMIN",
        roles: ["internal.finance"],
        verified: true,
        mfa: false,
    },
    {
        id: "usr_support",
        name: "Sam Ortiz",
        email: "support@haulr.test",
        password: "hunter22",
        role: "ADMIN",
        roles: ["internal.support"],
        verified: true,
        mfa: false,
    },
];

export const MOCK_SCENARIOS: Record<string, MockScenario> = {
    "busy@haulr.test": { kind: "rate-limited", retryAfter: 120 },
    "down@haulr.test": { kind: "unavailable" },
};

export const MOCK_RESET_TOKENS: Record<string, string> = {
    rst_dispatch: "dispatch@northline.example",
    rst_busy: "busy@haulr.test",
    rst_down: "down@haulr.test",
};

export const MOCK_OUTAGE_TOKENS: readonly string[] = ["rst_outage"];

export const MOCK_VERIFY_TOKENS: Record<string, string> = {
    vrf_fresh: "fresh@northline.example",
    vrf_dispatch: "dispatch@northline.example",
    vrf_busy: "busy@haulr.test",
    vrf_down: "down@haulr.test",
};

export const MOCK_BREACHED_PASSWORDS: readonly string[] = ["password", "password1", "12345678", "qwerty123", "iloveyou"];

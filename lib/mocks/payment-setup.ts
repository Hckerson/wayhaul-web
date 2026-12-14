import type { MockPaymentMethod } from "@/lib/types";

interface SetupSession {
    organisation: string;
    used: boolean;
}

const holder = globalThis as {
    haulrPaymentSetup?: {
        sessions: Map<string, SetupSession>;
        methods: Map<string, MockPaymentMethod>;
    };
};
export const paymentSetup = () => (holder.haulrPaymentSetup ??= { sessions: new Map(), methods: new Map() });

export const attachedMethods = (organisation: string | null) => [...paymentSetup().methods.values()].filter((method) => method.organisation === organisation);

export const attachedMethod = (organisation: string, methodId: string | null) => {
    const method = methodId ? paymentSetup().methods.get(methodId) : undefined;
    return method?.organisation === organisation ? method : null;
};

const PATTERN = /^pm_(card|ach)_([a-z]+)_(\d{4})_(verified|verifying|failed)$/;

export const methodFromProcessor = (organisation: string, processorMethodId: string): MockPaymentMethod | null => {
    const match = PATTERN.exec(processorMethodId);
    if (!match) return null;
    const [, kind, brand, last4, outcome] = match;
    const type = kind === "ach" ? "ach" : "card";
    const status = outcome === "verifying" ? "pendingVerification" : outcome === "failed" ? "failed" : "verified";
    const label = type === "ach" ? `${brand[0].toUpperCase()}${brand.slice(1)} account` : `${brand[0].toUpperCase()}${brand.slice(1)} card`;
    return {
        id: processorMethodId,
        organisation,
        type,
        label,
        last4,
        brand: type === "card" ? brand : null,
        status,
        isDefault: false,
    };
};

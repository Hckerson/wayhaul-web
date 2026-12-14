import { TIME_MS } from "@/lib/constants";
import type { CarrierAuthorityDto, CarrierCompanyDto, CarrierOnboardingDto, ComplianceItemDto, ComplianceStatusDto } from "@/lib/contract/schemas";
import { MOCK_CARRIER_REVIEW, MOCK_CARRIER_SEEDS } from "@/lib/data/mocks/carrier-onboarding";
import { MOCK_REGISTRY } from "@/lib/data/mocks/carrier-registry";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { AGREEMENT_VERSION, CARRIER_STEPS } from "@/lib/carrier-onboarding/constants";
import { complianceOf } from "@/lib/mocks/carrier-compliance";
import { attachedMethod, paymentSetup } from "@/lib/mocks/payment-setup";
import type { CarrierStepId, MockCarrierSeed } from "@/lib/types";

interface StepMark {
    state: "todo" | "saved";
    savedAt: number | null;
    savedBy: string | null;
}

export interface CarrierRecord {
    organisation: string;
    version: number;
    steps: Record<CarrierStepId, StepMark>;
    authority: CarrierAuthorityDto | null;
    company: CarrierCompanyDto | null;
    agreement: { version: string; signerName: string; signedAt: number; ip: string } | null;
    payoutId: string | null;
    status: ComplianceStatusDto["status"] | null;
    reasons: string[];
    requested: ComplianceItemDto[];
    requestedAt: number | null;
    submittedAt: number | null;
    expectedAt: number | null;
    seed: MockCarrierSeed;
    rivalPlayed: boolean;
}

const holder = globalThis as { haulrCarrierOnboarding?: Map<string, CarrierRecord> };
const records = () => (holder.haulrCarrierOnboarding ??= new Map());
const iso = (moment: number | null) => (moment === null ? null : new Date(moment).toISOString());

const seeded = (organisation: string, seed: MockCarrierSeed): CarrierRecord => {
    const now = new Date().getTime();
    const mark = (step: CarrierStepId): StepMark => {
        const saved = seed.saved[step];
        return saved ? { state: "saved", savedAt: now - saved.hoursAgo * TIME_MS.hour, savedBy: saved.by } : { state: "todo", savedAt: null, savedBy: null };
    };
    const registry = seed.usdot ? MOCK_REGISTRY[seed.usdot] : undefined;
    const payoutId = seed.payout ? `pm_ach_bank_${seed.payout.last4}_verified` : null;
    if (seed.payout && payoutId) paymentSetup().methods.set(payoutId, { id: payoutId, organisation, type: "ach", label: seed.payout.label, last4: seed.payout.last4, brand: null, status: "verified", isDefault: true });
    const submittedAt = seed.compliance ? now - TIME_MS.day : null;
    return {
        organisation,
        version: 1,
        steps: { authority: mark("authority"), company: mark("company"), documents: mark("documents"), payout: mark("payout"), review: mark("review") },
        authority: registry ? { usdot: registry.usdot, mc: registry.mc, legalName: registry.legalName, status: registry.status, manualReview: false } : null,
        company: seed.company ?? null,
        agreement: seed.signed ? { version: AGREEMENT_VERSION, signerName: seed.saved.authority?.by ?? "", signedAt: now - TIME_MS.day, ip: MOCK_CARRIER_REVIEW.signerIp } : null,
        payoutId,
        status: seed.compliance?.status ?? null,
        reasons: seed.compliance?.reasons ?? [],
        requested: seed.compliance?.outstanding ?? [],
        requestedAt: seed.compliance?.outstanding ? now - TIME_MS.hour : null,
        submittedAt,
        expectedAt: seed.compliance ? now + seed.compliance.expectedInHours * TIME_MS.hour : null,
        seed,
        rivalPlayed: false,
    };
};

export const carrierRecordOf = (organisation: string) => {
    const store = records();
    const found = store.get(organisation);
    if (found) return found;
    if (!Object.hasOwn(MOCK_CARRIER_SEEDS, organisation)) return null;
    const record = seeded(organisation, MOCK_CARRIER_SEEDS[organisation]);
    store.set(organisation, record);
    return record;
};

export const markCarrierStep = (record: CarrierRecord, step: CarrierStepId, by: string) => {
    record.steps[step] = { state: "saved", savedAt: new Date().getTime(), savedBy: by };
    record.version += 1;
};

export const carrierView = (record: CarrierRecord, access: { readOnly: boolean; viewAs: boolean }): CarrierOnboardingDto => {
    const method = attachedMethod(record.organisation, record.payoutId);
    return {
        organisation: { id: record.organisation, name: MOCK_ORGANISATIONS[record.organisation]?.name ?? record.organisation },
        version: record.version,
        ...access,
        steps: CARRIER_STEPS.map((id) => ({ id, state: record.steps[id].state, savedAt: iso(record.steps[id].savedAt), savedBy: record.steps[id].savedBy })),
        authority: record.authority,
        company: record.company,
        agreement: record.agreement ? { version: record.agreement.version, signerName: record.agreement.signerName, signedAt: new Date(record.agreement.signedAt).toISOString() } : null,
        payout: method ? { id: method.id, type: method.type, label: method.label, last4: method.last4, brand: method.brand, status: method.status, isDefault: true } : null,
        compliance: complianceOf(record),
    };
};

export const carrierStanding = (organisation: string) => {
    const record = Object.hasOwn(MOCK_CARRIER_SEEDS, organisation) ? carrierRecordOf(organisation) : null;
    if (!record || record.status === "Approved") return null;
    return record.submittedAt === null ? "onboarding" : "review";
};

import { TIME_MS } from "@/lib/constants";
import type { CreditDecisionDto, OnboardingContactDto, OnboardingStepDto, ShipperCompanyDto, ShipperOnboardingDto } from "@/lib/contract/schemas";
import { MOCK_CREDIT, MOCK_ONBOARDING_SEEDS } from "@/lib/data/mocks/onboarding";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { attachedMethod } from "@/lib/mocks/payment-setup";
import type { BillingOption, MockOnboardingSeed, OnboardingStepId } from "@/lib/types";

interface StepMark {
    state: OnboardingStepDto["state"];
    savedAt: number | null;
    savedBy: string | null;
}

export interface OnboardingRecord {
    organisation: string;
    version: number;
    steps: Record<OnboardingStepId, StepMark>;
    company: ShipperCompanyDto | null;
    contacts: OnboardingContactDto[];
    option: BillingOption | null;
    methodId: string | null;
    credit: CreditDecisionDto | null;
    creditDueAt: number | null;
    screeningUntil: number | null;
    seed: MockOnboardingSeed;
    rivalPlayed: boolean;
}

const STEP_IDS: readonly OnboardingStepId[] = ["company", "billing", "team"];
const holder = globalThis as {
    haulrOnboarding?: Map<string, OnboardingRecord>;
};
const records = () => (holder.haulrOnboarding ??= new Map());
const iso = (moment: number | null) => (moment === null ? null : new Date(moment).toISOString());

const seeded = (organisation: string, seed: MockOnboardingSeed): OnboardingRecord => {
    const now = new Date().getTime();
    const mark = (step: OnboardingStepId): StepMark => {
        const saved = seed.saved[step];
        return saved
            ? {
                  state: "saved",
                  savedAt: now - saved.hoursAgo * TIME_MS.hour,
                  savedBy: saved.by,
              }
            : { state: "todo", savedAt: null, savedBy: null };
    };
    const steps = {
        company: mark("company"),
        billing: mark("billing"),
        team: mark("team"),
    };
    const decidedAt = iso(steps.billing.savedAt);
    return {
        organisation,
        version: 1,
        steps,
        company: seed.company ?? null,
        contacts: [...(seed.contacts ?? [])],
        option: seed.option ?? null,
        methodId: null,
        credit: seed.credit && decidedAt ? { ...seed.credit, submittedAt: decidedAt, decidedAt } : null,
        creditDueAt: null,
        screeningUntil: null,
        seed,
        rivalPlayed: false,
    };
};

export const onboardingOf = (organisation: string) => {
    const store = records();
    const found = store.get(organisation);
    if (found) return found;
    if (!Object.hasOwn(MOCK_ONBOARDING_SEEDS, organisation)) return null;
    const record = seeded(organisation, MOCK_ONBOARDING_SEEDS[organisation]);
    store.set(organisation, record);
    return record;
};

const settle = (record: OnboardingRecord, now: number) => {
    const { credit, creditDueAt } = record;
    if (!credit || credit.status !== "pending" || creditDueAt === null || now < creditDueAt) return;
    const declined = record.seed.outcome === "declined";
    record.credit = declined
        ? {
              ...credit,
              status: "declined",
              reason: MOCK_CREDIT.declineReason,
              decidedAt: iso(now),
          }
        : {
              ...credit,
              status: "approved",
              ...MOCK_CREDIT.approved,
              decidedAt: iso(now),
          };
    record.creditDueAt = null;
};

export const canPost = (record: OnboardingRecord) => {
    if (record.steps.billing.state !== "saved") return false;
    if (record.option === "terms") return record.credit?.status === "approved";
    return attachedMethod(record.organisation, record.methodId)?.status === "verified";
};

const screeningClear = (record: OnboardingRecord, now: number) => record.screeningUntil === null || now >= record.screeningUntil;

export const isActive = (record: OnboardingRecord) => STEP_IDS.every((step) => record.steps[step].state !== "todo") && canPost(record) && screeningClear(record, new Date().getTime());

export const markStep = (record: OnboardingRecord, step: OnboardingStepId, by: string, state: StepMark["state"] = "saved") => {
    record.steps[step] = { state, savedAt: new Date().getTime(), savedBy: by };
    record.version += 1;
};

export const onboardingView = (record: OnboardingRecord, access: { readOnly: boolean; viewAs: boolean }): ShipperOnboardingDto => {
    const now = new Date().getTime();
    settle(record, now);
    const method = attachedMethod(record.organisation, record.methodId);
    return {
        organisation: {
            id: record.organisation,
            name: MOCK_ORGANISATIONS[record.organisation]?.name ?? record.organisation,
        },
        status: isActive(record) ? "active" : "inProgress",
        version: record.version,
        ...access,
        canPost: canPost(record),
        steps: STEP_IDS.map((id) => ({
            id,
            state: record.steps[id].state,
            savedAt: iso(record.steps[id].savedAt),
            savedBy: record.steps[id].savedBy,
        })),
        company: record.company,
        billing: {
            contacts: record.contacts,
            option: record.option,
            credit: record.credit,
            method: method ? { ...method, isDefault: true } : null,
        },
        screening: screeningClear(record, now) ? { state: "clear", expectedBy: null } : { state: "review", expectedBy: iso(record.screeningUntil) },
    };
};

export const onboardingPending = (organisation: string) => {
    const record = onboardingOf(organisation);
    return record ? !isActive(record) : false;
};

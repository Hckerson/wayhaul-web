import type { BillingOption, OnboardingStepId, RevenueBand, TeamRole, VolumeBand } from "@/lib/types";

export const ONBOARDING_STEPS: readonly OnboardingStepId[] = ["company", "billing", "team"];
export const VOLUME_BANDS: readonly VolumeBand[] = ["under10", "from10to50", "from50to200", "over200"];
export const REVENUE_BANDS: readonly RevenueBand[] = ["under1m", "from1to10m", "from10to50m", "over50m"];
export const BILLING_OPTIONS: readonly BillingOption[] = ["terms", "prepay"];
export const MEMBER_ROLES = ["shipper.member", "shipper.admin"] as const satisfies readonly TeamRole[];

export const ONBOARDING = {
    stepParam: "step",
    orgParam: "org",
    taxIdPattern: /^\d{2}-?\d{7}$/,
    postalPattern: /^\d{5}(-\d{4})?$/,
    regionPattern: /^[A-Za-z]{2}$/,
    maxContacts: 4,
    maxLanes: 6,
    maxYears: 200,
    creditPollMs: 3_000,
    draftDays: 30,
    draftKey: "haulr.onboarding.shipper",
} as const;

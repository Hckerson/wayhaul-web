import { CARRIER_AGREEMENT } from "@/lib/data/legal/carrier-agreement";
import type { CarrierRegion, CarrierStepId } from "@/lib/types";

export const CARRIER_STEPS: readonly CarrierStepId[] = ["authority", "company", "documents", "payout", "review"];
export const CARRIER_REGIONS: readonly CarrierRegion[] = ["northeast", "southeast", "midwest", "south", "mountain", "west"];

export const AGREEMENT_VERSION = CARRIER_AGREEMENT.versions[0].version;

export const CARRIER_ONBOARDING = {
    usdotPattern: /^\d{1,8}$/,
    mcPattern: /^(MC-?)?\d{4,7}$/i,
    slowLookupMs: 1_000,
    manualOfferMs: 5_000,
    maxLanes: 12,
    maxFleet: 10_000,
    statusRefreshMs: 60_000,
    queueDatabase: "haulr-onboarding",
    queueDays: 7,
    dateTimeFormat: "d MMMM yyyy, h:mm a",
} as const;

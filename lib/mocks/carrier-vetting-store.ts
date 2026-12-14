import { TIME_MS } from "@/lib/constants";
import type { VettingDecisionRecordDto, VettingSignalReviewDto } from "@/lib/contract/schemas";
import { MOCK_VETTING, MOCK_VETTING_DEFAULT } from "@/lib/data/mocks/vetting-evidence";
import { carrierRecordOf } from "@/lib/mocks/carrier-onboarding-store";

export interface VettingState {
    fetchedAt: number;
    computedAt: number;
    signals: Map<string, { version: number; reviewed: VettingSignalReviewDto | null; rivalPlayed: boolean }>;
    rivalPlayed: boolean;
    lastDecision: VettingDecisionRecordDto | null;
}

const holder = globalThis as typeof globalThis & { haulrVetting?: Map<string, VettingState> };

export const vettingSeedOf = (organisation: string) => (Object.hasOwn(MOCK_VETTING, organisation) ? MOCK_VETTING[organisation] : MOCK_VETTING_DEFAULT);

export const applicationOf = (organisation: string) => {
    const record = carrierRecordOf(organisation);
    return record && record.steps.authority.state === "saved" ? record : null;
};

export const vettingStateOf = (organisation: string): VettingState => {
    const store = (holder.haulrVetting ??= new Map());
    const known = store.get(organisation);
    if (known) return known;
    const now = new Date().getTime();
    const seed = vettingSeedOf(organisation);
    const state: VettingState = {
        fetchedAt: now - (seed.sourceDown ? seed.sourceDown.fetchedDaysAgo * TIME_MS.day : TIME_MS.hour),
        computedAt: now - 2 * TIME_MS.hour,
        signals: new Map(seed.signals.map((signal) => [signal.id, { version: 1, reviewed: null, rivalPlayed: false }])),
        rivalPlayed: false,
        lastDecision: null,
    };
    store.set(organisation, state);
    return state;
};

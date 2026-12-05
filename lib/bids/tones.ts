import type { BidDecision, ButtonTone } from "@/lib/types";

export const DECISION_TONES: Record<BidDecision, ButtonTone> = {
    accept: "ink",
    approve: "ink",
    counter: "outline",
    decline: "quiet",
    reject: "quiet",
};

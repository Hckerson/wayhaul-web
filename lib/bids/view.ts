import { BID_SORTS, OPEN_BIDS } from "@/lib/bids/constants";
import type { BidDto, BidListDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import type { BidDecision, BidSort, SignalTone, TableSort } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

export const isLive = (bid: BidDto, now: number | null) => OPEN_BIDS.includes(bid.state) && (now === null || Date.parse(bid.expiresAt) > now);

export const shownState = (bid: BidDto, now: number | null): BidDto["state"] => (OPEN_BIDS.includes(bid.state) && !isLive(bid, now) ? "Expired" : bid.state);

export const decisionsFor = (bid: BidDto, live: boolean, responder: boolean): BidDecision[] => {
    if (!live) return [];
    const approval: BidDecision[] = bid.approval?.canDecide ? ["approve", "reject"] : [];
    if (!responder) return approval;
    if (bid.state === "Submitted") return bid.range ? ["accept", "counter", "decline"] : ["accept", "decline"];
    return [...approval, "decline"];
};

export const STATE_TONES: Record<BidDto["state"], SignalTone> = {
    Submitted: "live",
    Countered: "neutral",
    PendingApproval: "warning",
    Accepted: "success",
    Declined: "muted",
    Withdrawn: "muted",
    Expired: "muted",
};

const SORT_VALUES: Record<BidSort, (bid: BidDto) => number> = {
    amount: ({ amountCents }) => amountCents,
    difference: ({ amountCents }) => amountCents,
    expiry: ({ expiresAt }) => Date.parse(expiresAt),
    score: ({ scorecard }) => scorecard?.onTimePercent ?? -1,
};

export const sortBids = (bids: readonly BidDto[], sort: TableSort) => {
    const column = BID_SORTS.find((key) => key === sort.column);
    if (!column) return bids;
    const sign = sort.direction === "ascending" ? 1 : -1;
    return [...bids].sort((one, other) => sign * (SORT_VALUES[column](one) - SORT_VALUES[column](other)));
};

export const overLimit = (bid: BidDto, limitCents: number | null) => limitCents !== null && bid.amountCents > limitCents;

export const targetGap = (amountCents: number, { targetCents, currency }: Pick<BidListDto, "targetCents" | "currency">) => {
    const gap = amountCents - targetCents;
    const { same, above, below } = BIDS_COPY.table;
    return { gap, text: gap === 0 ? same : fillTemplate(gap > 0 ? above : below, { amount: formatMoney(Math.abs(gap), currency) }) };
};

"use client";
import BidHistory from "@/components/common/bid-history";
import Button from "@/components/ui/button";
import { DECISION_TONES } from "@/lib/bids/tones";
import type { BidDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import type { BidAsk, BidDecision } from "@/lib/types";

interface Props {
    bid: BidDto;
    decisions: readonly BidDecision[];
    onDecide: (ask: BidAsk) => void;
}

export default function BidDetail({ bid, decisions, onDecide }: Props) {
    return (
        <div className="flex flex-col gap-4 px-4 py-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
            <div className="max-w-xl min-w-0 flex-1">
                <BidHistory bid={bid} you="shipper" them={bid.carrier.name} />
            </div>
            {decisions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                    {decisions.map((decision) => (
                        <Button key={decision} tone={DECISION_TONES[decision]} size="sm" className="min-h-11" onPress={() => onDecide({ bid, decision })}>
                            {BIDS_COPY.actions[decision]}
                        </Button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}

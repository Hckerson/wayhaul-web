"use client";
import { useState } from "react";
import CarrierBidForm from "@/components/common/carrier-bid-form";
import CarrierBidStatus from "@/components/common/carrier-bid-status";
import Panel from "@/components/ui/panel";
import { OPEN_BIDS } from "@/lib/bids/constants";
import { CARRIER_BID_COPY as copy } from "@/lib/data/bids/carrier-copy";
import { useMyBid } from "@/lib/hooks/use-bids";

interface Props {
    loadId: string;
    timeZone: string;
}

export default function CarrierBid({ loadId, timeZone }: Props) {
    const mine = useMyBid(loadId);
    const [again, setAgain] = useState(false);
    if (!mine.data) return null;
    const { bid } = mine.data;
    const showStatus = bid !== null && (OPEN_BIDS.includes(bid.state) || !again);

    return (
        <Panel label={copy.label}>
            {showStatus ? <CarrierBidStatus bid={bid} onAgain={() => setAgain(true)} /> : <CarrierBidForm loadId={loadId} mine={mine.data} timeZone={timeZone} onSent={() => setAgain(false)} />}
        </Panel>
    );
}

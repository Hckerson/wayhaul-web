"use client";
import type { ReactNode } from "react";
import BidReliability from "@/components/common/bid-reliability";
import Countdown from "@/components/ui/countdown";
import Drawer from "@/components/ui/drawer";
import { targetGap } from "@/lib/bids/view";
import type { BidDto, BidListDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    bids: readonly BidDto[];
    list: BidListDto;
}

const { table: copy } = BIDS_COPY;

export default function BidCompare({ isOpen, onOpenChange, bids, list }: Props) {
    const measures: { id: string; label: string; cell: (bid: BidDto) => ReactNode }[] = [
        { id: "amount", label: copy.amount, cell: (bid) => <span className="font-mono tabular-nums">{formatMoney(bid.amountCents, bid.currency)}</span> },
        { id: "difference", label: copy.difference, cell: (bid) => targetGap(bid.amountCents, list).text },
        { id: "expiry", label: copy.expiry, cell: (bid) => <Countdown deadline={bid.expiresAt} format="words" label={copy.expiry} /> },
        { id: "round", label: copy.roundLabel, cell: (bid) => fillTemplate(copy.round, { round: String(bid.round), max: String(bid.maxRounds) }) },
        { id: "reliability", label: copy.reliability, cell: (bid) => <BidReliability scorecard={bid.scorecard} /> },
        { id: "note", label: BIDS_COPY.history.label, cell: (bid) => bid.note ?? "" },
    ];

    return (
        <Drawer isOpen={isOpen} onOpenChange={onOpenChange} title={fillTemplate(copy.compareTitle, { count: String(bids.length) })} width="md">
            <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                    <caption className="sr-only">{fillTemplate(copy.compareTitle, { count: String(bids.length) })}</caption>
                    <thead>
                        <tr className="border-border border-b">
                            <td />
                            {bids.map((bid) => (
                                <th key={bid.id} scope="col" className="text-text px-2 py-2 text-left align-bottom text-sm font-normal">
                                    {bid.carrier.name}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {measures.map(({ id, label, cell }) => (
                            <tr key={id} className="border-border border-b align-top">
                                <th scope="row" className="haulr-label text-text-muted py-2 pr-2 text-left font-normal">
                                    {label}
                                </th>
                                {bids.map((bid) => (
                                    <td key={bid.id} className="text-text-secondary px-2 py-2">
                                        {cell(bid)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Drawer>
    );
}

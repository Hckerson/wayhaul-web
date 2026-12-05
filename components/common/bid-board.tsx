"use client";
import { useState } from "react";
import { bidColumns } from "@/components/common/bid-columns";
import BidCompare from "@/components/common/bid-compare";
import BidDetail from "@/components/common/bid-detail";
import UpdatedAge from "@/components/common/updated-age";
import Button from "@/components/ui/button";
import DataTable from "@/components/ui/data-table";
import { BID_DECISIONS, BIDDING } from "@/lib/bids/constants";
import { decisionsFor, isLive, shownState, sortBids } from "@/lib/bids/view";
import type { BidDto, BidListDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { useNow } from "@/lib/hooks/use-now";
import type { BidAsk, TableSort } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    list: BidListDto;
    reference: string;
    updatedAt: number;
    failed: boolean;
    onRetry: () => void;
    responder: boolean;
    onDecide: (ask: BidAsk) => void;
}

const { table: copy, actions, status } = BIDS_COPY;

export default function BidBoard({ list, reference, updatedAt, failed, onRetry, responder, onDecide }: Props) {
    const now = useNow();
    const [sort, setSort] = useState<TableSort>({ column: "amount", direction: "ascending" });
    const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
    const [open, setOpen] = useState<string | null>(null);
    const [comparing, setComparing] = useState(false);
    const rows = sortBids(list.items, sort);
    const chosen = rows.filter(({ id }) => picked.has(id));
    const decisions = (bid: BidDto) => decisionsFor(bid, isLive(bid, now), responder);

    return (
        <>
            <DataTable
                caption={fillTemplate(copy.caption, { reference })}
                count={rows.length}
                note={
                    now !== null && now - updatedAt > BIDDING.staleMs ? (
                        <span className="text-signal-warning">
                            <UpdatedAge at={updatedAt} template={copy.stale} />
                        </span>
                    ) : (
                        <UpdatedAge at={updatedAt} template={copy.checked} />
                    )
                }
                columns={bidColumns(list, now)}
                rows={rows}
                rowKey={({ id }) => id}
                rowLabel={({ carrier }) => carrier.name}
                rowSignature={({ version, state }) => `${version}:${state}`}
                sort={sort}
                onSortChange={setSort}
                failed={failed}
                onRetry={onRetry}
                selection={{
                    keys: picked,
                    onChange: setPicked,
                    actions: (keys) => (
                        <Button tone="outline" size="sm" isDisabled={keys.size < 2 || keys.size > BIDDING.compareMax} disabledReason={keys.size > BIDDING.compareMax ? fillTemplate(copy.compareMax, { max: String(BIDDING.compareMax) }) : undefined} onPress={() => setComparing(true)}>
                            {copy.compare}
                        </Button>
                    ),
                }}
                preview={{ open, onOpen: setOpen, render: (bid) => <BidDetail bid={bid} decisions={decisions(bid)} onDecide={onDecide} /> }}
                menu={{
                    items: (bid) => {
                        const legal = decisions(bid);
                        return legal.length > 0
                            ? legal.map((decision) => ({ id: decision, label: actions[decision], destructive: decision === "decline" || decision === "reject" }))
                            : [{ id: "none", label: status[shownState(bid, now)], disabledReason: status[shownState(bid, now)] }];
                    },
                    onAction: (bid, id) => {
                        const decision = BID_DECISIONS.find((candidate) => candidate === id);
                        if (decision) onDecide({ bid, decision });
                    },
                }}
            />
            <BidCompare isOpen={comparing && chosen.length > 1} onOpenChange={setComparing} bids={chosen} list={list} />
        </>
    );
}

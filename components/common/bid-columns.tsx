import clsx from "clsx";
import BidReliability from "@/components/common/bid-reliability";
import Countdown from "@/components/ui/countdown";
import StatusLabel from "@/components/ui/status-label";
import { BIDDING } from "@/lib/bids/constants";
import { overLimit, shownState, STATE_TONES, targetGap } from "@/lib/bids/view";
import type { BidDto, BidListDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { TIME_MS } from "@/lib/constants";
import type { TableColumn } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

const { table: copy, status, approval } = BIDS_COPY;

export const bidColumns = (list: BidListDto, now: number | null): TableColumn<BidDto>[] => [
    {
        key: "carrier",
        label: copy.carrier,
        rowHeader: true,
        width: "22%",
        cell: (bid) => (
            <span className="flex flex-col gap-0.5">
                <span className="text-text text-sm">{bid.carrier.name}</span>
                <span className="text-text-muted text-xs">{fillTemplate(copy.round, { round: String(bid.round), max: String(bid.maxRounds) })}</span>
            </span>
        ),
    },
    { key: "score", label: copy.reliability, sortable: true, width: "22%", cell: (bid) => <BidReliability scorecard={bid.scorecard} /> },
    {
        key: "amount",
        label: copy.amount,
        sortable: true,
        align: "end",
        cell: (bid) => (
            <span className="flex flex-col items-end gap-0.5">
                <span className="text-text font-mono text-base tabular-nums">{formatMoney(bid.amountCents, bid.currency)}</span>
                {overLimit(bid, list.limitCents) ? <span className="text-signal-warning text-xs">{copy.over}</span> : null}
            </span>
        ),
    },
    {
        key: "difference",
        label: copy.difference,
        sortable: true,
        align: "end",
        phone: "aside",
        cell: (bid) => {
            const { gap, text } = targetGap(bid.amountCents, list);
            return <span className={clsx("font-mono text-xs tabular-nums", gap > 0 ? "text-signal-warning" : gap < 0 ? "text-success" : "text-text-secondary")}>{text}</span>;
        },
    },
    {
        key: "expiry",
        label: copy.expiry,
        sortable: true,
        cell: (bid) => <Countdown deadline={bid.expiresAt} format="words" warnAt={BIDDING.expiringMs / TIME_MS.second} label={copy.expiry} className="text-xs" />,
    },
    {
        key: "status",
        label: copy.status,
        cell: (bid) => {
            const state = shownState(bid, now);
            return (
                <span className="flex flex-col gap-1">
                    <StatusLabel label={status[state]} tone={STATE_TONES[state]} pulse={state === "Submitted"} />
                    {bid.approval && state === "PendingApproval" ? (
                        <span className="text-text-muted text-xs">
                            {fillTemplate(approval.waiting, { name: bid.approval.requestedBy, approvers: bid.approval.approvers.join(", ") || approval.anyApprover })}
                        </span>
                    ) : null}
                </span>
            );
        },
    },
];

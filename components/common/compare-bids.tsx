"use client";
import { useEffect, useRef, useState } from "react";
import BidBoard from "@/components/common/bid-board";
import BidBooked from "@/components/common/bid-booked";
import BidContext from "@/components/common/bid-context";
import BidDecisionDialog from "@/components/common/bid-decision-dialog";
import SectionState from "@/components/common/section-state";
import TenderProgress from "@/components/common/tender-progress";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { useSession } from "@/components/providers/session-provider";
import { can } from "@/lib/auth/capabilities";
import type { BidResultDto, LoadDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { useBids } from "@/lib/hooks/use-bids";
import { useNow } from "@/lib/hooks/use-now";
import { minutesSince } from "@/lib/loads/tracking";
import { ageOf } from "@/lib/tracking/view";
import type { ActionFailure, BidAsk, Crumb } from "@/lib/types";
import { errorMessage } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    initial: LoadDto;
    trail: readonly Crumb[];
}

const { done, table, empty } = BIDS_COPY;

export default function CompareBids({ initial, trail }: Props) {
    const bids = useBids(initial.id);
    const responder = can(useSession()?.roles ?? [], "respondToBids");
    const announce = useAnnounce();
    const now = useNow();
    const heading = useRef<HTMLHeadingElement>(null);
    const outcome = useRef<HTMLDivElement>(null);
    const seen = useRef<ReadonlySet<string> | null>(null);
    const [ask, setAsk] = useState<BidAsk | null>(null);
    const accepted = bids.data?.items.find(({ state }) => state === "Accepted") ?? null;
    const reference = initial.id;

    useEffect(() => {
        const ids = bids.data?.items.map(({ id }) => id);
        if (!ids) return;
        const before = seen.current;
        const fresh = before ? ids.filter((id) => !before.has(id)).length : 0;
        seen.current = new Set(ids);
        if (fresh > 0) announce({ message: pluralize(fresh, table.newBids) });
    }, [bids.data, announce]);

    const onDone = ({ bid }: BidResultDto, { decision }: BidAsk) => {
        setAsk(null);
        const words = { carrier: bid.carrier.name, reference, name: bid.approval?.requestedBy ?? "", approvers: bid.approval?.approvers.join(", ") || BIDS_COPY.approval.anyApprover };
        announce({ message: fillTemplate(bid.state === "PendingApproval" ? done.approvalPending : done[decision], words) });
        requestAnimationFrame(() => (bid.state === "Accepted" ? outcome.current : heading.current)?.focus());
    };

    const onMoved = (failure: ActionFailure) => {
        setAsk(null);
        announce({ message: failure.errorClass === "precondition" ? done.stale : errorMessage(failure), tone: "assertive" });
        void bids.refetch();
        requestAnimationFrame(() => heading.current?.focus());
    };

    return (
        <div className="flex flex-col gap-4">
            <BidContext initial={initial} trail={trail} list={bids.data} heading={heading} />
            {accepted ? <BidBooked ref={outcome} bid={accepted} reference={reference} /> : null}
            <TenderProgress loadId={initial.id} />
            <SectionState
                label={fillTemplate(table.caption, { reference })}
                query={bids}
                isEmpty={(list) => list.items.length === 0}
                empty={
                    <div className="border-border flex flex-col gap-1 border-l-2 py-1 pl-4">
                        <p className="text-text text-lg">{empty.title}</p>
                        <p className="text-text-secondary text-xs">{fillTemplate(empty.body, { age: bids.data && now !== null ? ageOf(minutesSince(bids.data.postedAt, now)) : "" })}</p>
                    </div>
                }
            >
                {(list) => <BidBoard list={list} reference={reference} updatedAt={bids.dataUpdatedAt} failed={bids.isRefetchError} onRetry={() => void bids.refetch()} responder={responder} onDecide={setAsk} />}
            </SectionState>
            <BidDecisionDialog
                key={ask ? `${ask.bid.id}:${ask.decision}:${ask.bid.version}` : "closed"}
                ask={ask}
                list={bids.data}
                reference={reference}
                timeZone={initial.stops[0].facility.timeZone}
                onClose={() => setAsk(null)}
                onDone={onDone}
                onMoved={onMoved}
            />
        </div>
    );
}

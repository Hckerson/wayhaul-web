"use client";
import { APPROVALS } from "@/lib/approvals/constants";
import { laneComparison } from "@/lib/approvals/view";
import { APPROVALS_COPY } from "@/lib/data/approvals/copy";
import { useApprovalLane } from "@/lib/hooks/use-approvals";
import { useNow } from "@/lib/hooks/use-now";
import { useSlow } from "@/lib/hooks/use-slow";
import { minutesSince } from "@/lib/loads/tracking";
import { ageOf } from "@/lib/tracking/view";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    requestId: string;
    amountCents: number;
}

const { lane: copy, decisions } = APPROVALS_COPY;

export default function ApprovalLane({ requestId, amountCents }: Props) {
    const lane = useApprovalLane(requestId);
    const slow = useSlow(lane.isPending, APPROVALS.slowLaneMs);
    const now = useNow();
    const { data } = lane;

    if (!data) {
        return <p className="text-text-muted text-xs" role="status">{lane.isPending ? (slow ? copy.slow : copy.loading) : null}</p>;
    }

    const { headline, range } = laneComparison(amountCents, data);

    return (
        <section aria-label={copy.label} className="flex flex-col gap-2 text-xs">
            <p className="text-text text-sm">{headline}</p>
            {range ? <p className="text-text-secondary">{range}</p> : null}
            {data.similar.length > 0 ? (
                <div className="flex flex-col gap-1">
                    <p className="haulr-label text-text-muted">{copy.similar}</p>
                    <ul className="flex flex-col gap-0.5">
                        {data.similar.map((item) => (
                            <li key={item.requestId} className="text-text-secondary">
                                {fillTemplate(copy.similarItem, {
                                    decision: decisions[item.decision],
                                    amount: formatMoney(item.amountCents, data.currency),
                                    load: item.loadId,
                                    age: now === null ? "" : ageOf(minutesSince(item.at, now)),
                                })}
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </section>
    );
}

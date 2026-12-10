"use client";
import Link from "next/link";
import ApprovalDecision from "@/components/common/approval-decision";
import ApprovalLane from "@/components/common/approval-lane";
import BidReliability from "@/components/common/bid-reliability";
import LaneLabel from "@/components/common/lane-label";
import MoneyBreakdown from "@/components/common/money-breakdown";
import Countdown from "@/components/ui/countdown";
import Panel from "@/components/ui/panel";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { overLimitText } from "@/lib/approvals/view";
import { QUIET_LINK } from "@/lib/auth/constants";
import type { ApprovalDecisionResultDto, ApprovalRequestDto } from "@/lib/contract/schemas";
import { APPROVALS_COPY as copy } from "@/lib/data/approvals/copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { useApprovalRequest } from "@/lib/hooks/use-approvals";
import { useNow } from "@/lib/hooks/use-now";
import { POST_PARAMS } from "@/lib/loads/posting";
import { minutesSince } from "@/lib/loads/tracking";
import { stopMoment } from "@/lib/loads/view";
import { ageOf } from "@/lib/tracking/view";
import type { ActionFailure } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    initial: ApprovalRequestDto;
    onDecided: (result: ApprovalDecisionResultDto) => void;
    onMoved: (failure: ActionFailure) => void;
}

const { detail } = copy;

export default function ApprovalDetail({ initial, onDecided, onMoved }: Props) {
    const { data: request = initial } = useApprovalRequest(initial.id);
    const now = useNow();
    const { subject, decision } = request;
    const facts = [
        { id: "pickup", label: detail.pickup, value: stopMoment(subject.pickupStart, subject.timeZone) },
        { id: "equipment", label: detail.equipment, value: `${LOAD_COPY.equipment[subject.equipment]} · ${subject.commodity}` },
        { id: "limit", label: detail.limit, value: `${formatMoney(request.limitCents, request.amount.currency)} · ${request.requester.name}` },
    ];

    return (
        <div className="flex flex-col gap-4">
            <Panel label={copy.typeLong[request.type]} aside={<StatusLabel label={copy.status[request.status]} tone={copy.tones[request.status]} />}>
                <div className="flex flex-col gap-1">
                    <p className="text-text-muted font-mono text-xs">{request.loadId}</p>
                    <p className="haulr-lane text-2xl tracking-tight">
                        <LaneLabel origin={subject.origin.city} destination={subject.destination.city} />
                    </p>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-text font-mono text-3xl tracking-tight tabular-nums">{formatMoney(request.amount.totalCents, request.amount.currency)}</p>
                    <p className={request.amount.totalCents > request.limitCents ? "text-signal-warning text-xs" : "text-text-muted text-xs"}>{overLimitText(request)}</p>
                </div>
                <dl className="grid grid-cols-1 gap-px sm:grid-cols-3">
                    {facts.map(({ id, label, value }) => (
                        <div key={id} className="bg-background-muted/40 flex flex-col gap-1 p-3">
                            <dt className="haulr-label text-text-muted">{label}</dt>
                            <dd className="text-text text-xs">{value}</dd>
                        </div>
                    ))}
                </dl>
                {subject.carrier ? (
                    <div className="flex flex-col gap-1">
                        <p className="haulr-label text-text-muted">{detail.carrier}</p>
                        <p className="text-text text-sm">{subject.carrier.name}</p>
                        <BidReliability scorecard={subject.scorecard} />
                    </div>
                ) : null}
                {request.note ? (
                    <figure className="border-border flex flex-col gap-1 border-l-2 pl-3">
                        <figcaption className="haulr-label text-text-muted">{detail.note}</figcaption>
                        <blockquote className="text-text-secondary text-xs">{request.note}</blockquote>
                    </figure>
                ) : null}
                {request.status === "pending" ? (
                    <p className="text-text-secondary flex flex-wrap items-baseline gap-x-2 text-xs">
                        <span>{detail.deadline}</span>
                        <Countdown deadline={request.deadline} format="words" label={detail.deadline} />
                        <span className="text-text-muted">{stopMoment(request.deadline, subject.timeZone)}</span>
                    </p>
                ) : null}
                {request.canDecide ? (
                    <ApprovalDecision request={request} onDecided={onDecided} onMoved={onMoved} />
                ) : request.status === "pending" ? (
                    <p className="text-text-secondary text-xs">{request.mine ? detail.own : detail.readOnly}</p>
                ) : decision ? (
                    <div className="flex flex-col gap-1 text-xs">
                        <p className="text-text">{fillTemplate(detail.decided, { decision: copy.decisions[decision.decision], name: decision.by, age: now === null ? "" : ageOf(minutesSince(decision.at, now)) })}</p>
                        {decision.reason ? <p className="text-text-secondary">{fillTemplate(detail.reason, { reason: decision.reason })}</p> : null}
                    </div>
                ) : (
                    <p className="text-text-secondary text-xs">{request.status === "expired" ? detail.expiredBody : detail.withdrawnBody}</p>
                )}
                {request.status === "pending" ? <p className="text-text-muted text-xs">{fillTemplate(detail.approvers, { names: request.approvers.join(", ") })}</p> : null}
                <p className="flex flex-wrap gap-x-4 text-xs">
                    <Link href={appRoutes.load(request.loadId)} className={`${QUIET_LINK} inline-flex min-h-11 items-center`}>
                        {detail.open}
                    </Link>
                    {request.type === "bid" ? (
                        <Link href={appRoutes.bids(request.loadId)} className={`${QUIET_LINK} inline-flex min-h-11 items-center`}>
                            {detail.bids}
                        </Link>
                    ) : null}
                    {request.mine && request.status === "expired" && request.type === "post" ? (
                        <Link href={`${appRoutes.postLoad()}${queryString({ [POST_PARAMS.draft]: request.loadId })}`} className={`${QUIET_LINK} inline-flex min-h-11 items-center`}>
                            {detail.requote}
                        </Link>
                    ) : null}
                </p>
            </Panel>
            <MoneyBreakdown label={detail.amount} money={request.amount} />
            <Panel label={copy.lane.label}>
                <ApprovalLane requestId={request.id} amountCents={request.amount.totalCents} />
            </Panel>
        </div>
    );
}

"use client";
import { getLocalTimeZone } from "@internationalized/date";
import { useState } from "react";
import QuoteDeclineForm from "@/components/common/quote-decline-form";
import QuotePriceForm from "@/components/common/quote-price-form";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import SegmentedControl from "@/components/ui/segmented-control";
import type { QuoteDeskItemDto, QuoteDeskRequestDto } from "@/lib/contract/schemas";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { CURRENCY } from "@/lib/loads/constants";
import { stopMoment } from "@/lib/loads/view";
import { laneOf } from "@/lib/ops/quote-desk";
import { clockTime } from "@/lib/tracking/view";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    request: QuoteDeskRequestDto;
    next: QuoteDeskItemDto | null;
    onNext: (requestId: string) => void;
}

type Mode = "price" | "decline";

const { answer: copy, request: requestCopy } = QUOTE_DESK_COPY;

const summaryOf = ({ answer }: QuoteDeskRequestDto, zone: string) => {
    if (!answer) return null;
    const time = clockTime(answer.answeredAt, zone);
    if (answer.declineReason) return fillTemplate(requestCopy.answered.declined, { name: answer.answeredBy, time, reason: copy.reasons[answer.declineReason] });
    return fillTemplate(requestCopy.answered.priced, {
        name: answer.answeredBy,
        time,
        price: formatMoney(answer.shipperPriceCents ?? 0, CURRENCY),
        pay: formatMoney(answer.carrierPayCents ?? 0, CURRENCY),
        until: answer.validUntil ? stopMoment(answer.validUntil, zone) : "",
    });
};

export default function QuoteAnswer({ request, next, onNext }: Props) {
    const [mode, setMode] = useState<Mode>("price");
    const zone = getLocalTimeZone();
    const summary = summaryOf(request, zone);
    const open = request.status === "requested";

    return (
        <Panel label={copy.label}>
            <div className="flex flex-col gap-4">
                {open && request.owner?.mine ? (
                    <>
                        <SegmentedControl label={copy.label} options={copy.modes} value={mode} onChange={setMode} />
                        {mode === "price" ? <QuotePriceForm request={request} /> : <QuoteDeclineForm request={request} />}
                    </>
                ) : open ? (
                    <p className="text-text-secondary text-sm">{copy.claimFirst}</p>
                ) : (
                    <p role="status" className="text-text-secondary text-sm">
                        {summary ?? requestCopy.states[request.status].label}
                    </p>
                )}
                {!open && request.answer?.declineMessage ? <blockquote className="border-border-dark text-text-secondary border-l-2 pl-3 text-xs">{request.answer.declineMessage}</blockquote> : null}
                {!open && next ? (
                    <Button tone="outline" size="sm" className="self-start" onPress={() => onNext(next.id)}>
                        {fillTemplate(copy.next, { lane: laneOf(next) })}
                    </Button>
                ) : null}
            </div>
        </Panel>
    );
}

"use client";
import { getLocalTimeZone } from "@internationalized/date";
import Button from "@/components/ui/button";
import Countdown from "@/components/ui/countdown";
import type { QuoteRequestDto } from "@/lib/contract/schemas";
import { CUSTOM_QUOTE_COPY as copy } from "@/lib/data/loads/custom-quote-copy";
import { OPEN_STATUSES } from "@/lib/loads/custom-quote";
import { stopMoment } from "@/lib/loads/view";
import { TIME_MS } from "@/lib/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    request: QuoteRequestDto;
    withdrawing: boolean;
    onWithdraw: () => void;
    onAgain: (() => void) | null;
}

const WARN_SECONDS = (15 * TIME_MS.minute) / TIME_MS.second;

const sentence = ({ status, deadline, quote, declineReason }: QuoteRequestDto, zone: string) => {
    const time = status === "requested" ? deadline : (quote?.validUntil ?? deadline);
    const reason = declineReason ? copy.declineReasons[declineReason] : copy.declineReasons.other;
    return fillTemplate(copy.statuses[status], { time: stopMoment(time, zone), reason });
};

export default function CustomQuoteStatus({ request, withdrawing, onWithdraw, onAgain }: Props) {
    const zone = getLocalTimeZone();
    const open = OPEN_STATUSES.includes(request.status);

    return (
        <div className="flex flex-col gap-2 text-sm">
            <p role="status" className={request.status === "declined" || request.status === "void" ? "text-text" : "text-text-secondary"}>
                {request.overdue ? copy.overdue : sentence(request, zone)}
            </p>
            {request.status === "requested" && !request.overdue ? <Countdown deadline={request.deadline} format="words" label={copy.timeLeft} warnAt={WARN_SECONDS} className="text-xs" /> : null}
            {request.declineMessage ? <blockquote className="border-border-dark text-text-secondary border-l-2 pl-3 text-xs">{request.declineMessage}</blockquote> : null}
            {request.status === "priced" && request.accessorials ? <p className="text-text-muted text-xs">{fillTemplate(copy.accessorials, { text: request.accessorials })}</p> : null}
            <div className="flex flex-wrap gap-3">
                {open ? (
                    <Button tone="link" size="inline" pending={withdrawing} onPress={onWithdraw}>
                        {copy.withdraw}
                    </Button>
                ) : null}
                {!open && onAgain ? (
                    <Button tone="link" size="inline" onPress={onAgain}>
                        {copy.again}
                    </Button>
                ) : null}
            </div>
        </div>
    );
}

"use client";
import { getLocalTimeZone } from "@internationalized/date";
import Countdown from "@/components/ui/countdown";
import { TIME_MS } from "@/lib/constants";
import type { TicketQueueItemDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useNow } from "@/lib/hooks/use-now";
import { SUPPORT_CONSOLE } from "@/lib/support/constants";
import { shortTime } from "@/lib/tracking/view";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    item: Pick<TicketQueueItemDto, "respondBy" | "firstResponseAt">;
}

const copy = SUPPORT_CONSOLE_COPY.target;
const SECONDS_PER_MINUTE = 60;

export default function TicketResponseTarget({ item }: Props) {
    const now = useNow();
    const zone = getLocalTimeZone();
    if (item.firstResponseAt) return <span className="text-text-muted">{fillTemplate(copy.responded, { time: shortTime(item.firstResponseAt, zone) })}</span>;
    const due = Date.parse(item.respondBy);
    const left = now === null ? null : due - now;
    if (left !== null && left <= 0) return <span className="text-error">{fillTemplate(copy.overdue, { time: shortTime(item.respondBy, zone) })}</span>;
    if (left !== null && left <= SUPPORT_CONSOLE.nearBreachMinutes * TIME_MS.minute) {
        return (
            <span className="text-signal-warning inline-flex items-center gap-1.5">
                {copy.dueIn}
                <Countdown deadline={item.respondBy} format="words" warnAt={SUPPORT_CONSOLE.nearBreachMinutes * SECONDS_PER_MINUTE} label={copy.dueIn} />
            </span>
        );
    }
    return <span className="text-text-muted">{fillTemplate(copy.respondBy, { time: shortTime(item.respondBy, zone) })}</span>;
}

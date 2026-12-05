"use client";
import Countdown from "@/components/ui/countdown";
import { ATTENTION } from "@/lib/attention/constants";
import { dueSoon, dueText } from "@/lib/attention/view";
import { TIME_MS } from "@/lib/constants";
import { ATTENTION_COPY } from "@/lib/data/attention/copy";
import { useNow } from "@/lib/hooks/use-now";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    deadline: string;
    timeZone: string | null;
}

const WARN_SECONDS = (ATTENTION.countdownMinutes * TIME_MS.minute) / TIME_MS.second;

export default function AttentionDue({ deadline, timeZone }: Props) {
    const now = useNow();
    const time = dueText(deadline, timeZone);

    if (now !== null && Date.parse(deadline) <= now) return <p className="text-signal-danger text-xs">{fillTemplate(ATTENTION_COPY.overdue, { time })}</p>;

    return (
        <p className="text-text-secondary flex flex-wrap items-baseline justify-end gap-x-2 text-xs">
            <span>{fillTemplate(ATTENTION_COPY.due, { time })}</span>
            {now !== null && dueSoon(deadline, now) ? <Countdown deadline={deadline} format="words" warnAt={WARN_SECONDS} label={time} /> : null}
        </p>
    );
}

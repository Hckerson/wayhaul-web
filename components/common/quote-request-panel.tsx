"use client";
import { getLocalTimeZone } from "@internationalized/date";
import Button from "@/components/ui/button";
import Countdown from "@/components/ui/countdown";
import Kbd from "@/components/ui/kbd";
import StatusLabel from "@/components/ui/status-label";
import { TIME_MS } from "@/lib/constants";
import type { QuoteDeskRequestDto } from "@/lib/contract/schemas";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { useDeadlineAlerts } from "@/lib/hooks/use-deadline-alerts";
import { stopMoment } from "@/lib/loads/view";
import { QUOTE_DESK, QUOTE_SHORTCUTS } from "@/lib/ops/constants";
import { laneOf } from "@/lib/ops/quote-desk";
import { clockTime } from "@/lib/tracking/view";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    request: QuoteDeskRequestDto;
    claiming: boolean;
    releasing: boolean;
    onClaim: () => void;
    onRelease: () => void;
}

const { request: copy } = QUOTE_DESK_COPY;
const WARN_SECONDS = (QUOTE_DESK.warnMinutes[0] * TIME_MS.minute) / TIME_MS.second;

const freightFacts = ({ freight, miles }: QuoteDeskRequestDto) =>
    [
        freight.commodity,
        LOAD_COPY.equipment[freight.equipment],
        fillTemplate(copy.weight, { weight: freight.weightLb.toLocaleString() }),
        freight.pallets ? fillTemplate(copy.pallets, { count: String(freight.pallets) }) : null,
        freight.tempMinF !== null && freight.tempMaxF !== null ? fillTemplate(copy.temp, { min: String(freight.tempMinF), max: String(freight.tempMaxF) }) : null,
        fillTemplate(copy.miles, { miles: miles.toLocaleString() }),
    ].filter((fact) => fact !== null);

export default function QuoteRequestPanel({ request, claiming, releasing, onClaim, onRelease }: Props) {
    const zone = getLocalTimeZone();
    const lane = laneOf(request);
    const open = request.status === "requested";
    const mine = request.owner?.mine === true;
    const [fifteen, five] = QUOTE_DESK.warnMinutes;
    useDeadlineAlerts({
        deadline: open && mine ? request.deadline : null,
        marks: [
            { minutes: fifteen, message: fillTemplate(copy.warn.fifteen, { lane }) },
            { minutes: five, message: fillTemplate(copy.warn.five, { lane }) },
        ],
        expired: fillTemplate(copy.warn.passed, { lane }),
    });
    const owner = request.owner ? (mine ? copy.yours : fillTemplate(copy.theirs, { name: request.owner.name })) : copy.nobody;

    return (
        <header className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="text-text text-xl font-medium">{lane}</h2>
                    <p className="text-text-secondary text-sm">
                        {request.shipper.name} · {copy.why[request.reason]}
                    </p>
                </div>
                <StatusLabel {...copy.states[request.status]} />
            </div>
            {open ? (
                <div className="border-border flex flex-wrap items-center justify-between gap-3 border-y py-3">
                    <div className="flex flex-col gap-0.5 text-xs">
                        <span className={request.overdue ? "text-error" : "text-text-secondary"}>
                            {request.overdue ? fillTemplate(copy.overdue, { time: clockTime(request.deadline, zone) }) : fillTemplate(copy.due, { time: clockTime(request.deadline, zone) })}
                        </span>
                        {request.overdue ? null : <Countdown deadline={request.deadline} format="words" label={copy.timeLeft} warnAt={WARN_SECONDS} className="text-xs" />}
                        <span className="text-text-muted">{owner}</span>
                    </div>
                    {mine ? (
                        <Button tone="outline" size="sm" pending={releasing} pendingLabel={copy.releasing} onPress={onRelease}>
                            {copy.release} <Kbd keys={[QUOTE_SHORTCUTS.release.toUpperCase()]} />
                        </Button>
                    ) : request.owner ? null : (
                        <Button tone="ink" size="sm" pending={claiming} pendingLabel={copy.claiming} onPress={onClaim}>
                            {copy.claim} <Kbd keys={[QUOTE_SHORTCUTS.claim.toUpperCase()]} />
                        </Button>
                    )}
                </div>
            ) : null}
            {request.changedBy && request.changedAt ? (
                <p className="text-text border-accent border-l-2 pl-3 text-xs">{fillTemplate(copy.changed, { name: request.changedBy, time: clockTime(request.changedAt, zone) })}</p>
            ) : null}
            <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
                <dt className="haulr-label text-text-muted">{copy.stops}</dt>
                <dd className="flex flex-col gap-1">
                    {request.stops.map((stop, index) => (
                        <span key={`${stop.type}-${index}`} className="text-text-secondary">
                            <span className="text-text">{`${copy.stopTypes[stop.type]} · ${stop.city}, ${stop.region}`}</span> {stopMoment(stop.windowStart, stop.timeZone)}
                        </span>
                    ))}
                </dd>
                <dt className="haulr-label text-text-muted">{copy.freight}</dt>
                <dd className="text-text-secondary">{freightFacts(request).join(" · ")}</dd>
                <dt className="haulr-label text-text-muted">{copy.note}</dt>
                <dd className={request.note ? "text-text" : "text-text-muted"}>{request.note ?? copy.noNote}</dd>
            </dl>
        </header>
    );
}

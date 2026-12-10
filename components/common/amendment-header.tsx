"use client";
import { useState } from "react";
import Breadcrumbs from "@/components/common/breadcrumbs";
import Countdown from "@/components/ui/countdown";
import StatusLabel from "@/components/ui/status-label";
import type { AmendmentDto, LoadDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY as copy } from "@/lib/data/loads/amendment-copy";
import { AMENDMENT_WARN_SECONDS } from "@/lib/loads/constants";
import { stopMoment } from "@/lib/loads/view";
import type { Crumb } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    amendment: AmendmentDto;
    load: LoadDto;
    trail: readonly Crumb[];
    onExpire: () => void;
}

export default function AmendmentHeader({ amendment, load, trail, onExpire }: Props) {
    const [seen] = useState(amendment.version);
    const zone = load.stops[0].facility.timeZone;
    const open = amendment.status === "open";

    return (
        <header className="flex flex-col gap-3">
            <Breadcrumbs trail={trail} current={amendment.id} mono />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h1 className="text-text text-h5 tracking-tight">{fillTemplate(copy.title, { proposer: amendment.proposerOrganisation, load: load.id })}</h1>
                <StatusLabel {...copy.statuses[amendment.status]} pulse={open} />
            </div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className={amendment.material ? "haulr-label text-signal-warning" : "haulr-label text-text-muted"}>{amendment.material ? copy.material : copy.minor}</span>
                <span aria-hidden className="text-text-muted">
                    ·
                </span>
                <span className="text-text-secondary">
                    {fillTemplate(copy.requestedBy, { name: amendment.proposedBy, organisation: amendment.proposerOrganisation, time: stopMoment(amendment.proposedAt, zone) })}
                </span>
            </p>
            {open ? (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="text-text-secondary">{fillTemplate(copy.respondBy, { time: stopMoment(amendment.respondBy, zone) })}</span>
                    <Countdown deadline={amendment.respondBy} format="words" warnAt={AMENDMENT_WARN_SECONDS} label={copy.timeLeft} onExpire={onExpire} />
                </p>
            ) : null}
            {amendment.revisedAt ? <p className="text-text-secondary text-xs">{fillTemplate(copy.revised, { name: amendment.proposedBy, time: stopMoment(amendment.revisedAt, zone) })}</p> : null}
            <p role="status" className="text-signal-warning text-xs empty:hidden">
                {amendment.version > seen ? copy.revisedAnnounce : null}
            </p>
        </header>
    );
}

"use client";
import Link from "next/link";
import Countdown from "@/components/ui/countdown";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { COMPLIANCE_DASHBOARD } from "@/lib/compliance/constants";
import { TIME_MS } from "@/lib/constants";
import { ageOf, flagsOf, slaText } from "@/lib/compliance/dashboard";
import { STATUS_TONES } from "@/lib/compliance/view";
import type { VettingQueueItemDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";
import { useNow } from "@/lib/hooks/use-now";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    item: VettingQueueItemDto;
}

const copy = COMPLIANCE_DASHBOARD_COPY.queue;

export default function ComplianceQueueItem({ item }: Props) {
    const now = useNow();
    const sla = now === null ? null : slaText(item, now);
    const flags = flagsOf(item);

    return (
        <li className="border-border flex flex-wrap items-start gap-x-4 gap-y-1 border-b py-2.5 first:pt-0 last:border-b-0 last:pb-0">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href={appRoutes.carrierVetting(item.carrier.id)}
                        aria-label={fillTemplate(copy.open, { carrier: item.carrier.name })}
                        className="text-text hover:text-accent focus-visible:outline-text text-sm underline-offset-4 outline-none hover:underline focus-visible:outline-2"
                    >
                        {item.carrier.name}
                    </Link>
                    <StatusLabel label={VETTING_COPY.status[item.status]} tone={STATUS_TONES[item.status]} />
                </div>
                {flags.length ? <p className="text-signal-danger text-xs">{flags.join(" · ")}</p> : null}
            </div>
            <div className="flex flex-col items-end gap-0.5 text-xs">
                {item.submittedAt && now !== null ? <span className="text-text-muted">{fillTemplate(copy.waiting, { age: ageOf(item.submittedAt, now) })}</span> : null}
                {item.sla === "nearBreach" && item.dueAt ? (
                    <Countdown deadline={item.dueAt} format="words" warnAt={COMPLIANCE_DASHBOARD.nearBreachMs / TIME_MS.second} label={copy.nearBreach} />
                ) : sla ? (
                    <span className={item.sla === "breached" ? "text-error" : "text-text-secondary"}>{sla}</span>
                ) : null}
            </div>
        </li>
    );
}

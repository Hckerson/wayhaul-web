import Breadcrumbs from "@/components/common/breadcrumbs";
import StatusLabel from "@/components/ui/status-label";
import { bookedText, STATUS_TONES, vettingTime } from "@/lib/compliance/view";
import type { CarrierVettingDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import type { Crumb } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    vetting: CarrierVettingDto;
    trail: readonly Crumb[];
}

const copy = VETTING_COPY.header;

export default function VettingHeader({ vetting, trail }: Props) {
    const { carrier, status, submittedAt, dueAt, overdue, authority, bookedLoads } = vetting;
    const submitted = authority.submitted;
    const facts = [
        submitted ? `${copy.usdot} ${submitted.usdot}` : null,
        submitted ? `${copy.mc} ${submitted.mc}` : null,
        submittedAt ? fillTemplate(copy.submitted, { date: vettingTime(submittedAt) }) : copy.notSubmitted,
        bookedText(bookedLoads),
    ].filter((fact) => fact !== null);

    return (
        <header className="flex flex-col gap-2">
            <Breadcrumbs trail={trail} current={carrier.name} />
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-text text-h5 tracking-tight">{carrier.name}</h1>
                <StatusLabel label={VETTING_COPY.status[status]} tone={STATUS_TONES[status]} pulse={status === "PendingReview"} />
            </div>
            <p className="text-text-secondary flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs">
                {facts.map((fact) => (
                    <span key={fact}>{fact}</span>
                ))}
            </p>
            {dueAt ? <p className={overdue ? "text-error text-xs" : "text-text-muted text-xs"}>{fillTemplate(overdue ? copy.overdue : copy.due, { date: vettingTime(dueAt) })}</p> : null}
        </header>
    );
}

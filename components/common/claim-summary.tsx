import Link from "next/link";
import Panel from "@/components/ui/panel";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { claimDay, partiesText, subjectText, turnText } from "@/lib/claims/view";
import type { ClaimDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { RECORD_LINK } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    claim: ClaimDto;
}

const copy = CLAIM_DETAIL_COPY.summary;
const TERM = "haulr-label text-text-muted";

export default function ClaimSummary({ claim }: Props) {
    const subject = claim.subject;

    return (
        <Panel label={copy.label} aside={<StatusLabel label={CLAIMS_COPY.status[claim.status]} tone={CLAIMS_COPY.tones[claim.status]} />}>
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-text text-base">
                        {CLAIMS_COPY.types[claim.type]} · <span className="text-text-secondary">{partiesText(claim)}</span>
                    </p>
                    <p className={claim.turn?.mine ? "text-signal-warning text-xs" : "text-text-secondary text-xs"}>{turnText(claim)}</p>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
                    <div className="flex flex-col gap-0.5">
                        <dt className={TERM}>{copy.amount}</dt>
                        <dd className="text-text font-mono tabular-nums">{formatMoney(claim.amountCents, claim.currency)}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <dt className={TERM}>{copy.load}</dt>
                        <dd>
                            <Link href={appRoutes.load(claim.loadId)} className={RECORD_LINK}>
                                {claim.loadId}
                            </Link>
                            <span className="text-text-muted block text-xs">
                                {claim.lane.origin} → {claim.lane.destination}
                            </span>
                        </dd>
                    </div>
                    {subject ? (
                        <div className="flex flex-col gap-0.5">
                            <dt className={TERM}>{copy.subject}</dt>
                            <dd className="text-text-secondary text-xs">
                                {subjectText(subject)} · {formatMoney(subject.amountCents, claim.currency)}
                            </dd>
                        </div>
                    ) : null}
                </dl>
                <div className="flex flex-col gap-1">
                    <h3 className={TERM}>{copy.description}</h3>
                    <p className="text-text-secondary max-w-prose text-sm text-pretty whitespace-pre-line">{claim.description}</p>
                </div>
                <p className="text-text-muted text-xs">
                    {fillTemplate(copy.filed, { name: claim.filedBy, date: claimDay(claim.filedAt) })} · {fillTemplate(copy.window, { date: claimDay(claim.windowEndsAt) })}
                </p>
                {claim.viewerRole === "observer" ? <p className="text-text-muted border-border border-l-2 pl-3 text-xs">{copy.readOnly}</p> : null}
            </div>
        </Panel>
    );
}

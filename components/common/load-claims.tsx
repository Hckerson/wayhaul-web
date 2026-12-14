"use client";
import Link from "next/link";
import Panel from "@/components/ui/panel";
import ButtonLink from "@/components/ui/button-link";
import StatusLabel from "@/components/ui/status-label";
import { useSession } from "@/components/providers/session-provider";
import { appRoutes } from "@/lib/app-routes";
import { hasAnyRole } from "@/lib/auth/roles";
import { CLAIM_FILER_ROLES, CLAIM_READ_ROLES } from "@/lib/claims/constants";
import { claimDay } from "@/lib/claims/view";
import type { LoadDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { useClaimEligibility, useClaims } from "@/lib/hooks/use-claims";
import { RECORD_LINK } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    initial: LoadDto;
}

const copy = CLAIMS_COPY.load;

export default function LoadClaims({ initial }: Props) {
    const roles = useSession()?.roles ?? [];
    const reads = hasAnyRole(roles, CLAIM_READ_ROLES);
    const files = hasAnyRole(roles, CLAIM_FILER_ROLES);
    const claims = useClaims({ load: initial.id }, reads);
    const eligibility = useClaimEligibility(files ? initial.id : null);
    const items = claims.data?.items.filter((claim) => claim.loadId === initial.id) ?? [];
    const filing = eligibility.data?.state === "notDelivered" ? null : eligibility.data;

    if (!reads || (items.length === 0 && !filing)) return null;

    return (
        <Panel
            label={copy.label}
            aside={
                filing?.state === "open" ? (
                    <ButtonLink href={`${appRoutes.newClaim()}${queryString({ load: initial.id })}`} tone="outline" size="sm">
                        {CLAIMS_COPY.file}
                    </ButtonLink>
                ) : null
            }
        >
            <div className="flex flex-col gap-2 text-xs">
                {items.length === 0 ? (
                    <p className="text-text-secondary">{copy.none}</p>
                ) : (
                    <ul className="flex flex-col gap-1.5">
                        {items.map((claim) => (
                            <li key={claim.id} className="flex items-baseline justify-between gap-3">
                                <Link href={appRoutes.claim(claim.id)} className={RECORD_LINK}>
                                    {fillTemplate(copy.item, { id: claim.id, type: CLAIMS_COPY.types[claim.type], amount: formatMoney(claim.amountCents, claim.currency) })}
                                </Link>
                                <StatusLabel label={CLAIMS_COPY.status[claim.status]} tone={CLAIMS_COPY.tones[claim.status]} />
                            </li>
                        ))}
                    </ul>
                )}
                {filing?.windowEndsAt ? <p className="text-text-muted">{fillTemplate(filing.state === "open" ? copy.window : copy.closed, { date: claimDay(filing.windowEndsAt) })}</p> : null}
            </div>
        </Panel>
    );
}

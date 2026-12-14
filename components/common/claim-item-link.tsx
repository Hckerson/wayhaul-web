"use client";
import Link from "next/link";
import { useSession } from "@/components/providers/session-provider";
import { appRoutes } from "@/lib/app-routes";
import { hasAnyRole } from "@/lib/auth/roles";
import { CLAIM_FILER_ROLES, isOpenClaim } from "@/lib/claims/constants";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { useClaims } from "@/lib/hooks/use-claims";
import { FOCUS_RING } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    loadId: string;
    itemId: string;
    label: string;
}

const copy = CLAIMS_COPY.item;
const LINK = `${FOCUS_RING} text-xs underline-offset-4 hover:underline`;

export default function ClaimItemLink({ loadId, itemId, label }: Props) {
    const session = useSession();
    const claims = useClaims({ load: loadId });
    const open = claims.data?.items.find((claim) => claim.subject?.itemId === itemId && isOpenClaim(claim.status));

    if (open)
        return (
            <Link href={appRoutes.claim(open.id)} className={`${LINK} text-signal-warning`}>
                {fillTemplate(copy.open, { id: open.id })}
            </Link>
        );
    if (!claims.data || !session || !hasAnyRole(session.roles, CLAIM_FILER_ROLES)) return null;
    return (
        <Link href={`${appRoutes.newClaim()}${queryString({ load: loadId, item: itemId })}`} aria-label={fillTemplate(copy.disputeLabel, { label })} className={`${LINK} text-text-secondary hover:text-text`}>
            {copy.dispute}
        </Link>
    );
}

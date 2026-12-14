"use client";
import Link from "next/link";
import ClaimEvidence from "@/components/common/claim-evidence";
import ClaimExchange from "@/components/common/claim-exchange";
import ClaimHistory from "@/components/common/claim-history";
import ClaimResolution from "@/components/common/claim-resolution";
import ClaimSummary from "@/components/common/claim-summary";
import SectionFailure from "@/components/common/section-failure";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import { QUIET_LINK } from "@/lib/auth/constants";
import { claimDay } from "@/lib/claims/view";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_DETAIL_COPY as copy } from "@/lib/data/claims/detail-copy";
import { useClaim } from "@/lib/hooks/use-claims";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    claimId: string;
    filed: boolean;
}

export default function ClaimRecord({ claimId, filed }: Props) {
    const query = useClaim(claimId);
    const claim = query.data;

    if (!claim) {
        if (!query.isError) return <Skeleton lines={6} />;
        const failure = failureFrom(query.error);
        return failure?.errorClass === "not-found" ? (
            <div className="flex flex-col items-start gap-2">
                <p className="text-text-secondary text-sm">{copy.missing}</p>
                <Link href={appRoutes.claims()} className={QUIET_LINK}>
                    {copy.back}
                </Link>
            </div>
        ) : (
            <SectionFailure label={copy.summary.label} failure={failure} onRetry={() => void query.refetch()} />
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {filed && claim.turn ? (
                <p role="status" className="border-signal-success text-text border-l-2 py-1 pl-3 text-sm">
                    {fillTemplate(copy.filed, { id: claim.id, party: claim.turn.party === "respondent" ? claim.respondent.name : CLAIMS_COPY.turn.finance, deadline: claimDay(claim.turn.deadline) })}
                </p>
            ) : null}
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
                <div className="flex min-w-0 flex-col gap-4">
                    <ClaimSummary claim={claim} />
                    <ClaimExchange claim={claim} />
                </div>
                <div className="flex min-w-0 flex-col gap-4">
                    <ClaimResolution claim={claim} />
                    <ClaimEvidence claim={claim} />
                    <ClaimHistory history={claim.history} />
                </div>
            </div>
        </div>
    );
}

"use client";
import Link from "next/link";
import ClaimFilingForm from "@/components/common/claim-filing-form";
import ClaimLoadPicker from "@/components/common/claim-load-picker";
import SectionFailure from "@/components/common/section-failure";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import { claimDay } from "@/lib/claims/view";
import { CLAIM_FILING_COPY as copy } from "@/lib/data/claims/filing-copy";
import { useClaimEligibility } from "@/lib/hooks/use-claims";
import { QUIET_LINK } from "@/lib/auth/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    loadId: string | null;
    itemId: string | null;
}

export default function ClaimFiling({ loadId, itemId }: Props) {
    const eligibility = useClaimEligibility(loadId);
    const data = eligibility.data;
    if (!loadId) return <ClaimLoadPicker />;

    const another = (
        <Link href={appRoutes.newClaim()} className={QUIET_LINK}>
            {copy.another}
        </Link>
    );

    if (!data) {
        if (!eligibility.isError) return <Skeleton lines={4} />;
        const failure = failureFrom(eligibility.error);
        return failure?.errorClass === "not-found" ? (
            <div className="flex flex-col items-start gap-2">
                <p className="text-text-secondary text-sm">{copy.missing}</p>
                {another}
            </div>
        ) : (
            <SectionFailure label={copy.title} failure={failure} onRetry={() => void eligibility.refetch()} />
        );
    }

    const delivered = data.lane.deliveredAt ? claimDay(data.lane.deliveredAt) : "";
    const facts = (
        <p className="text-text-secondary text-xs">
            {fillTemplate(copy.load, { load: data.loadId, origin: data.lane.origin, destination: data.lane.destination, delivered })}
            {data.respondent ? ` ${fillTemplate(copy.against, { name: data.respondent.name })}` : ""}
            {data.state === "open" && data.windowEndsAt ? ` ${fillTemplate(copy.window, { date: claimDay(data.windowEndsAt) })}` : ""}
        </p>
    );

    return (
        <Panel label={copy.title} aside={data.state === "open" ? null : another}>
            <div className="flex flex-col gap-4">
                {facts}
                {data.state === "open" ? (
                    <ClaimFilingForm key={`${data.loadId}-${itemId ?? ""}`} eligibility={data} subjectId={data.subjects.some((subject) => subject.itemId === itemId) ? itemId : null} />
                ) : (
                    <p role="alert" className="border-signal-warning text-text border-l-2 py-1 pl-3 text-sm text-pretty">
                        {data.state === "windowClosed" ? fillTemplate(copy.blocked.windowClosed, { date: data.windowEndsAt ? claimDay(data.windowEndsAt) : "", delivered }) : copy.blocked.notDelivered}
                    </p>
                )}
            </div>
        </Panel>
    );
}

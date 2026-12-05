"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import QuoteAnswer from "@/components/common/quote-answer";
import QuoteEvidence from "@/components/common/quote-evidence";
import QuoteQueue from "@/components/common/quote-queue";
import QuoteRequestPanel from "@/components/common/quote-request-panel";
import SectionFailure from "@/components/common/section-failure";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Skeleton from "@/components/ui/skeleton";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { useQuoteDeskActions, useQuoteQueue, useQuoteRequest } from "@/lib/hooks/use-quote-desk";
import { deskQuery, deskSearch, laneOf, nextDue } from "@/lib/ops/quote-desk";
import type { QuoteDeskFilters } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    initial: { filters: QuoteDeskFilters; request: string | null };
}

const { request: copy, answer } = QUOTE_DESK_COPY;

export default function QuoteDesk({ initial }: Props) {
    const pathname = usePathname();
    const announce = useAnnounce();
    const [filters, setFilters] = useState(initial.filters);
    const [selected, setSelected] = useState(initial.request);
    const queue = useQuoteQueue(deskQuery(filters));
    const detail = useQuoteRequest(selected);
    const { claim, release } = useQuoteDeskActions(selected ?? "");
    const current = detail.data ?? null;
    const back = `${pathname}${deskSearch(filters, selected)}`;
    const failed = claim.isError ? failureFrom(claim.error) : release.isError ? failureFrom(release.error) : null;
    const missing = detail.isError && failureFrom(detail.error)?.errorClass === "not-found";
    const first = queue.data?.[0]?.id ?? null;

    useEffect(() => {
        window.history.replaceState(null, "", back);
    }, [back]);

    useEffect(() => {
        if (selected === null && first !== null) setSelected(first);
    }, [selected, first]);

    const select = (requestId: string) => {
        setSelected(requestId);
        claim.reset();
        release.reset();
    };

    const claimCurrent = () => {
        if (current?.status !== "requested" || current.owner) return;
        claim.mutate(current, { onSuccess: () => announce({ message: fillTemplate(copy.claimed, { lane: laneOf(current) }) }) });
    };

    const releaseCurrent = () => {
        if (!current?.owner?.mine) return;
        release.mutate(current, { onSuccess: () => announce({ message: fillTemplate(copy.released, { lane: laneOf(current) }) }) });
    };

    const changeFilters = (next: QuoteDeskFilters) => {
        setFilters(next);
        setSelected(null);
    };

    return (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(20rem,24rem)_minmax(0,1fr)]">
            <QuoteQueue queue={queue} filters={filters} onFilters={changeFilters} selected={selected} onSelect={select} onClaim={claimCurrent} onRelease={releaseCurrent} />
            <div className="flex min-w-0 flex-col gap-4">
                {selected === null || missing ? (
                    <p className="text-text-secondary text-sm">{missing ? copy.missing : copy.none}</p>
                ) : detail.isError ? (
                    <SectionFailure label={copy.none} failure={failureFrom(detail.error)} onRetry={() => void detail.refetch()} />
                ) : !current ? (
                    <Skeleton lines={6} />
                ) : (
                    <>
                        <QuoteRequestPanel request={current} claiming={claim.isPending} releasing={release.isPending} onClaim={claimCurrent} onRelease={releaseCurrent} />
                        {failed ? (
                            <p role="alert" className="text-error text-xs">
                                {failed.errorClass === "conflict" ? answer.conflict : errorMessage(failed)}
                            </p>
                        ) : null}
                        <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_24rem]">
                            <QuoteEvidence requestId={current.id} back={back} />
                            <QuoteAnswer key={current.id} request={current} next={nextDue(queue.data ?? [], current.id)} onNext={select} />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

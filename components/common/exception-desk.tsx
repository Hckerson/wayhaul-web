"use client";
import { useId } from "react";
import ExceptionContext from "@/components/common/exception-context";
import ExceptionLoadActions from "@/components/common/exception-load-actions";
import ExceptionOwnership from "@/components/common/exception-ownership";
import ExceptionQueue from "@/components/common/exception-queue";
import ExceptionResolve from "@/components/common/exception-resolve";
import ExceptionTrace from "@/components/common/exception-trace";
import SectionFailure from "@/components/common/section-failure";
import Skeleton from "@/components/ui/skeleton";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { useExceptionDesk } from "@/lib/hooks/use-exception-desk";
import type { ExceptionFilters } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";

interface Props {
    initial: { filters: ExceptionFilters; exception: string | null };
}

const { context: copy } = EXCEPTION_COPY;

export default function ExceptionDesk({ initial }: Props) {
    const resolveField = useId();
    const desk = useExceptionDesk(initial);
    const { current, detail, actions, problems } = desk;
    const mine = current?.owner?.mine === true;

    return (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(20rem,24rem)_minmax(0,1fr)]">
            <ExceptionQueue
                queue={desk.queue}
                filters={desk.filters}
                onFilters={desk.changeFilters}
                selected={desk.selected}
                onSelect={desk.select}
                onClaim={desk.claim}
                onResolve={() => (mine ? document.getElementById(resolveField)?.focus() : undefined)}
                onClaimNext={desk.claimNext}
                claimingNext={actions.claimNext.isPending}
            />
            <div className="flex min-w-0 flex-col gap-4">
                {problems.ownership && !current ? (
                    <p role="alert" className="text-error text-xs">
                        {problems.ownership}
                    </p>
                ) : null}
                {desk.selected === null || desk.missing ? (
                    <p className="text-text-secondary text-sm">{desk.missing ? copy.missing : copy.none}</p>
                ) : detail.isError ? (
                    <SectionFailure label={copy.failed} failure={failureFrom(detail.error)} onRetry={() => void detail.refetch()} />
                ) : !current ? (
                    <Skeleton lines={6} />
                ) : (
                    <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_22rem]">
                        <div className="flex min-w-0 flex-col gap-4">
                            <ExceptionContext exception={current} back={desk.back} />
                            <ExceptionTrace load={current.load} />
                        </div>
                        <div className="flex flex-col gap-4">
                            <ExceptionOwnership exception={current} actions={actions} onClaim={desk.claim} onRelease={desk.release} onHandOff={desk.handOff} />
                            {problems.ownership ? (
                                <p role="alert" className="text-error text-xs">
                                    {problems.ownership}
                                </p>
                            ) : null}
                            <ExceptionLoadActions exception={current} pending={actions.act.isPending} problem={problems.act} onAct={desk.act} />
                            {mine ? <ExceptionResolve key={current.id} fieldId={resolveField} pending={actions.resolve.isPending} problem={problems.resolve} onResolve={desk.resolve} /> : null}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

"use client";
import Link from "next/link";
import ConsoleLink from "@/components/auth/console-link";
import Button from "@/components/ui/button";
import { QUIET_LINK } from "@/lib/auth/constants";
import { loginRoute } from "@/lib/constants";
import { ESTIMATOR_COPY } from "@/lib/data/quotes/estimator";
import { useSaveEstimate } from "@/lib/hooks/use-save-estimate";
import { CUSTOM_QUOTE_PARAM, postLoadRoute } from "@/lib/loads/constants";
import type { LaneQuery, RateEstimate } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    lane: LaneQuery;
    estimate: RateEstimate;
    signedIn: boolean;
}

const { actions, result } = ESTIMATOR_COPY;

export default function EstimateActions({ lane, estimate, signedIn }: Props) {
    const save = useSaveEstimate();
    const carried = queryString(lane).slice(1);
    const through = (href: string) => (signedIn ? href : loginRoute(href));
    const saved = save.data?.ok === true;
    const failed = save.isError || save.data?.ok === false;

    return (
        <div className="flex flex-col gap-4">
            <ConsoleLink href={through(postLoadRoute(carried))} label={actions.post} />
            {estimate.confidence === "low" ? (
                <Link href={through(postLoadRoute(carried, CUSTOM_QUOTE_PARAM))} className={QUIET_LINK}>
                    {actions.custom}
                </Link>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                {signedIn && saved ? (
                    <p role="status" className="text-signal-success text-xs">
                        {actions.saved}
                    </p>
                ) : null}
                {signedIn && !saved ? (
                    <Button
                        tone="link"
                        size="inline"
                        pending={save.isPending}
                        pendingLabel={actions.saving}
                        onPress={() => save.mutate({ lane, rate: estimate.rate })}
                    >
                        {actions.save}
                    </Button>
                ) : null}
                <span aria-live="polite" className="text-error text-xs empty:hidden">
                    {failed ? actions.saveFailed : ""}
                </span>
            </div>
            <p className="text-text-muted text-xs">{result.notQuote}</p>
        </div>
    );
}

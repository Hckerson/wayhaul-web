"use client";
import { useState } from "react";
import SectionFailure from "@/components/common/section-failure";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { useSession } from "@/components/providers/session-provider";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Countdown from "@/components/ui/countdown";
import Panel from "@/components/ui/panel";
import { can } from "@/lib/auth/capabilities";
import { TENDER_COPY } from "@/lib/data/tenders/copy";
import { useDeadlineAlerts } from "@/lib/hooks/use-deadline-alerts";
import { useTenderActions, useTenderProgress } from "@/lib/hooks/use-tenders";
import { heldTime } from "@/lib/loads/posting";
import { TENDER } from "@/lib/tenders/constants";
import type { TenderOutcome } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    loadId: string;
}

const copy = TENDER_COPY;
const MARKS = [
    { minutes: TENDER.warnMinutes[0], message: copy.announce.five },
    { minutes: TENDER.warnMinutes[1], message: copy.announce.one },
];
const TONES = {
    waiting: "text-text-muted",
    offered: "text-text",
    declined: "text-text-muted",
    timedOut: "text-text-muted",
    skipped: "text-signal-warning",
    accepted: "text-signal-success",
} as const satisfies Record<TenderOutcome, string>;

export default function TenderProgress({ loadId }: Props) {
    const progress = useTenderProgress(loadId);
    const { skip } = useTenderActions(loadId);
    const announce = useAnnounce();
    const roles = useSession()?.roles ?? [];
    const [asking, setAsking] = useState(false);
    const data = progress.data;
    const current = data?.steps.find((step) => step.outcome === "offered") ?? null;
    const failure = failureFrom(progress.error);
    useDeadlineAlerts({ deadline: current?.endsAt ?? null, marks: MARKS, expired: copy.announce.expired });

    if (!data) return failure && failure.errorClass !== "not-found" ? <SectionFailure label={copy.title} failure={failure} onRetry={() => void progress.refetch()} /> : null;

    const accepted = data.steps.find((step) => step.outcome === "accepted");
    const headline = fillTemplate(copy.states[data.state], {
        carrier: current?.carrier.name ?? accepted?.carrier.name ?? "",
        time: heldTime(current?.endsAt ?? data.openMarketAt ?? new Date().toISOString()),
    });
    const skippable = (data.state === "offering" || data.state === "unfilled") && can(roles, "postLoads");
    const skipFailure = failureFrom(skip.error);

    return (
        <Panel label={copy.title}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="text-text text-sm">{headline}</p>
                {current?.endsAt ? <Countdown deadline={current.endsAt} format="words" label={copy.left} className="text-xs" /> : null}
            </div>
            {data.state === "offering" && data.openMarketAt ? <p className="text-text-secondary text-xs">{fillTemplate(copy.reaches, { time: heldTime(data.openMarketAt) })}</p> : null}
            {data.skippedBy ? <p className="text-text-secondary text-xs">{fillTemplate(copy.skippedBy, { name: data.skippedBy })}</p> : null}
            <ol aria-label={copy.stepsLabel} className="divide-border border-border flex flex-col divide-y border-y text-xs">
                {data.steps.map((step) => (
                    <li key={step.carrier.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1.5">
                        <span className="text-text">
                            <span className="text-text-muted font-mono tabular-nums">{`${step.position}. `}</span>
                            {step.carrier.name}
                        </span>
                        <span className={TONES[step.outcome]}>{step.reason ? `${copy.outcomes[step.outcome]}: ${step.reason}` : copy.outcomes[step.outcome]}</span>
                    </li>
                ))}
            </ol>
            {skippable ? (
                <Button tone="outline" size="sm" className="self-start" onPress={() => setAsking(true)}>
                    {copy.skip}
                </Button>
            ) : null}
            <ConfirmDialog
                isOpen={asking}
                onOpenChange={setAsking}
                title={copy.skipTitle}
                consequence={copy.skipBody}
                confirmLabel={copy.skipConfirm}
                cancelLabel={copy.skipCancel}
                pending={skip.isPending}
                error={skipFailure ? errorMessage(skipFailure) : undefined}
                onConfirm={() =>
                    skip.mutate(undefined, {
                        onSuccess: () => {
                            setAsking(false);
                            announce({ message: copy.skipped });
                        },
                    })
                }
            />
        </Panel>
    );
}

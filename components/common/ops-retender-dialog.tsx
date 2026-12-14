"use client";
import { useState } from "react";
import { nanoid } from "nanoid";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Dialog from "@/components/ui/dialog";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { CoverageRiskItemDto, RetenderOutcomeDto } from "@/lib/contract/schemas";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { useRetender } from "@/lib/hooks/use-exceptions";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    loads: readonly CoverageRiskItemDto[];
    isOpen: boolean;
    onClose: () => void;
    onDone: () => void;
}

const copy = OPS_DASHBOARD_COPY.retender;

export default function OpsRetenderDialog({ loads, isOpen, onClose, onDone }: Props) {
    const retender = useRetender();
    const announce = useAnnounce();
    const [key, setKey] = useState(nanoid);
    const [outcomes, setOutcomes] = useState<readonly RetenderOutcomeDto[] | null>(null);
    const [problem, setProblem] = useState<string | null>(null);

    const run = () => {
        setProblem(null);
        retender.mutate(
            { loadIds: loads.map((load) => load.loadId), idempotencyKey: key },
            {
                onSuccess: ({ outcomes: done }) => {
                    setOutcomes(done);
                    setKey(nanoid());
                    onDone();
                    announce({ message: pluralize(done.filter(({ outcome }) => outcome === "retendered" || outcome === "openMarket").length, copy.done) });
                },
                onError: (error) => {
                    const failure = failureFrom(error);
                    setProblem(failure ? errorMessage(failure) : null);
                },
            },
        );
    };
    const finish = () => {
        setOutcomes(null);
        onClose();
    };

    return (
        <>
            <ConfirmDialog
                isOpen={isOpen && outcomes === null}
                onOpenChange={(open) => (open ? undefined : onClose())}
                title={pluralize(loads.length, copy.title)}
                consequence={copy.consequence}
                confirmLabel={copy.confirm}
                cancelLabel={copy.cancel}
                onConfirm={run}
                pending={retender.isPending}
                error={problem ?? undefined}
            >
                <ul className="text-text-secondary flex flex-col gap-1 font-mono text-xs">
                    {loads.map((load) => (
                        <li key={load.loadId}>
                            {load.reference} · {load.origin} → {load.destination}
                        </li>
                    ))}
                </ul>
            </ConfirmDialog>
            <Dialog
                isOpen={outcomes !== null}
                onOpenChange={(open) => (open ? undefined : finish())}
                title={copy.doneTitle}
                width="sm"
                footer={
                    <Button tone="ink" onPress={finish}>
                        {copy.close}
                    </Button>
                }
            >
                <ul className="divide-border flex flex-col divide-y text-sm">
                    {outcomes?.map((outcome) => (
                        <li key={outcome.loadId} className="flex flex-col gap-0.5 py-2">
                            <span className="text-text font-mono">{outcome.reference ?? outcome.loadId}</span>
                            <span className="text-text-secondary text-xs">{fillTemplate(copy.outcomes[outcome.outcome], { carriers: String(outcome.carriers) })}</span>
                        </li>
                    ))}
                </ul>
            </Dialog>
        </>
    );
}

"use client";
import { formatDistanceToNow } from "date-fns";
import Button from "@/components/ui/button";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import type { StepConflict } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

export interface ConflictRow {
    label: string;
    theirs: string;
    mine: string;
}

interface Props {
    conflict: StepConflict;
    rows: readonly ConflictRow[];
    pending: boolean;
    onUseTheirs: () => void;
    onKeepMine: () => void;
}

const copy = ONBOARDING_COPY.conflict;

export default function OnboardingConflict({ conflict, rows, pending, onUseTheirs, onKeepMine }: Props) {
    const title = conflict.changedBy
        ? fillTemplate(copy.title, {
              name: conflict.changedBy,
              time: conflict.changedAt
                  ? formatDistanceToNow(new Date(conflict.changedAt), {
                        addSuffix: true,
                    })
                  : "",
          })
        : copy.unknown;

    return (
        <div role="alert" className="border-signal-warning-edge bg-signal-warning-wash flex flex-col gap-3 border px-3 py-2.5 text-xs">
            <div className="flex flex-col gap-1">
                <p className="text-text font-medium">{title}</p>
                <p className="text-text-secondary">{copy.body}</p>
            </div>
            {rows.length ? (
                <table className="w-full text-left">
                    <thead className="text-text-muted">
                        <tr>
                            <th scope="col" className="py-1 pr-3 font-normal">
                                <span className="sr-only">{copy.title}</span>
                            </th>
                            <th scope="col" className="py-1 pr-3 font-normal">
                                {copy.theirs}
                            </th>
                            <th scope="col" className="py-1 font-normal">
                                {copy.mine}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.label} className="border-border border-t align-top">
                                <th scope="row" className="text-text-muted py-1 pr-3 font-normal">
                                    {row.label}
                                </th>
                                <td className="text-text py-1 pr-3 break-words">{row.theirs || "—"}</td>
                                <td className="text-text py-1 break-words">{row.theirs === row.mine ? copy.same : row.mine || "—"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : null}
            <div className="flex flex-wrap gap-2">
                <Button tone="outline" size="sm" onPress={onUseTheirs} isDisabled={pending}>
                    {copy.useTheirs}
                </Button>
                <Button tone="ink" size="sm" onPress={onKeepMine} pending={pending}>
                    {copy.keepMine}
                </Button>
            </div>
        </div>
    );
}

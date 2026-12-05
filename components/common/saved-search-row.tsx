"use client";
import clsx from "clsx";
import { Notification, NotificationOff } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import Menu from "@/components/ui/menu";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { SavedSearchDto } from "@/lib/contract/schemas";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useSavedSearchActions } from "@/lib/hooks/use-saved";
import { boardHref, queryOfText, searchSummary } from "@/lib/load-board/search";
import { SAVED_ASKS } from "@/lib/saved/constants";
import { alertLine } from "@/lib/saved/search";
import type { SavedSearchAsk } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    search: SavedSearchDto;
    onAsk: (kind: SavedSearchAsk) => void;
}

const { searches: copy } = SAVED_COPY;

export default function SavedSearchRow({ search, onAsk }: Props) {
    const { update } = useSavedSearchActions();
    const announce = useAnnounce();
    const { name, alert, newMatches } = search;
    const criteria = queryOfText(search.query);

    const toggle = () =>
        update.mutate(
            { searchId: search.id, input: { version: search.version, paused: !alert.paused, pausedUntil: null } },
            {
                onSuccess: () => announce({ message: fillTemplate(alert.paused ? copy.resumed : copy.paused, { name }) }),
                onError: (error) => {
                    const failure = failureFrom(error);
                    if (failure) announce({ message: errorMessage(failure), tone: "assertive" });
                },
            },
        );

    return (
        <li className="border-border flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className="text-text truncate text-sm">{name}</h3>
                    <p className="text-text-secondary text-xs">{searchSummary(criteria)}</p>
                </div>
                <Menu
                    label={fillTemplate(copy.actions, { name })}
                    tone="ghost"
                    size="sm"
                    items={SAVED_ASKS.map((kind) => ({ id: kind, label: copy[kind], destructive: kind === "delete" }))}
                    onAction={(id) => {
                        const kind = SAVED_ASKS.find((candidate) => candidate === id);
                        if (kind) onAsk(kind);
                    }}
                />
            </div>
            <p className={clsx("text-xs", newMatches > 0 ? "text-accent" : "text-text-muted")}>{newMatches > 0 ? pluralize(newMatches, copy.newMatches) : copy.noNew}</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={clsx("text-xs", alert.paused ? "text-signal-warning" : "text-text-secondary")}>{alertLine(alert)}</span>
                <span className="flex items-center gap-2">
                    <Button
                        tone="quiet"
                        size="sm"
                        icon={alert.paused ? Notification : NotificationOff}
                        aria-label={fillTemplate(alert.paused ? copy.resumeFor : copy.pauseFor, { name })}
                        pending={update.isPending}
                        onPress={toggle}
                    >
                        {alert.paused ? copy.resume : copy.pause}
                    </Button>
                    <ButtonLink href={boardHref(criteria, "list", null, search.id)} tone="outline" size="sm">
                        {copy.open}
                    </ButtonLink>
                </span>
            </div>
        </li>
    );
}

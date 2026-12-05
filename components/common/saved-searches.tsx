"use client";
import { useState } from "react";
import SavedSearchAlerts from "@/components/common/saved-search-alerts";
import SavedSearchRename from "@/components/common/saved-search-rename";
import SavedSearchRow from "@/components/common/saved-search-row";
import SectionState from "@/components/common/section-state";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { SavedSearchDto } from "@/lib/contract/schemas";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useSavedSearchActions, useSavedSearches } from "@/lib/hooks/use-saved";
import type { SavedSearchAsk } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

const { searches: copy, remove: removal } = SAVED_COPY;

export default function SavedSearches() {
    const searches = useSavedSearches();
    const { remove } = useSavedSearchActions();
    const announce = useAnnounce();
    const [ask, setAsk] = useState<{ search: SavedSearchDto; kind: SavedSearchAsk } | null>(null);
    const failure = remove.isError ? failureFrom(remove.error) : null;
    const close = () => {
        setAsk(null);
        remove.reset();
    };

    const drop = (search: SavedSearchDto) =>
        remove.mutate(
            { searchId: search.id, input: { version: search.version } },
            {
                onSuccess: () => {
                    close();
                    announce({ message: fillTemplate(copy.deleted, { name: search.name }) });
                },
                onError: (error) => {
                    if (failureFrom(error)?.errorClass !== "not-found") return;
                    close();
                    announce({ message: fillTemplate(copy.missing, { name: search.name }), tone: "assertive" });
                },
            },
        );

    return (
        <Panel label={copy.label} aside={searches.data ? <span className="text-text-muted text-xs tabular-nums">{fillTemplate(copy.count, { count: String(searches.data.items.length), limit: String(searches.data.limit) })}</span> : null}>
            <SectionState
                label={copy.label}
                query={searches}
                isEmpty={(list) => list.items.length === 0}
                empty={
                    <div className="flex flex-col gap-1">
                        <p className="text-text text-sm">{copy.emptyTitle}</p>
                        <p className="text-text-secondary text-xs">{copy.emptyBody}</p>
                    </div>
                }
            >
                {(list) => (
                    <ul className="flex flex-col gap-3">
                        {list.items.map((search) => (
                            <SavedSearchRow key={search.id} search={search} onAsk={(kind) => setAsk({ search, kind })} />
                        ))}
                    </ul>
                )}
            </SectionState>
            {ask?.kind === "alerts" ? <SavedSearchAlerts key={ask.search.id} search={ask.search} smsAvailable={searches.data?.smsAvailable ?? false} onClose={close} /> : null}
            {ask?.kind === "rename" ? <SavedSearchRename key={ask.search.id} search={ask.search} onClose={close} /> : null}
            <ConfirmDialog
                isOpen={ask?.kind === "delete"}
                onOpenChange={(open) => {
                    if (!open) close();
                }}
                title={fillTemplate(removal.title, { name: ask?.search.name ?? "" })}
                consequence={removal.body}
                confirmLabel={removal.confirm}
                cancelLabel={removal.cancel}
                destructive
                pending={remove.isPending}
                error={failure && failure.errorClass !== "not-found" ? errorMessage(failure) : undefined}
                onConfirm={() => ask && drop(ask.search)}
            />
        </Panel>
    );
}

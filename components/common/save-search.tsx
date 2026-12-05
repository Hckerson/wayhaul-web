"use client";
import Link from "next/link";
import { useState } from "react";
import { Bookmark } from "@carbon/icons-react";
import SaveSearchDialog from "@/components/common/save-search-dialog";
import Button from "@/components/ui/button";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import { QUIET_LINK } from "@/lib/auth/constants";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useSavedSearchActions, useSavedSearches } from "@/lib/hooks/use-saved";
import { criteriaText } from "@/lib/load-board/search";
import type { LoadBoardQuery } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    query: LoadBoardQuery;
    saved: string | null;
    onSaved: (searchId: string) => void;
}

const { save: copy } = SAVED_COPY;

export default function SaveSearch({ query, saved, onSaved }: Props) {
    const searches = useSavedSearches();
    const { update } = useSavedSearchActions();
    const announce = useAnnounce();
    const [open, setOpen] = useState(false);
    const existing = searches.data?.items.find(({ id }) => id === saved) ?? null;
    const unchanged = existing !== null && existing.query === criteriaText(query);

    const keep = () => {
        if (!existing) return;
        update.mutate(
            { searchId: existing.id, input: { version: existing.version, query: criteriaText(query) } },
            {
                onSuccess: (search) => announce({ message: fillTemplate(copy.updated, { name: search.name }) }),
                onError: (error) => {
                    const failure = failureFrom(error);
                    if (failure) announce({ message: errorMessage(failure), tone: "assertive" });
                },
            },
        );
    };

    return (
        <div className="flex flex-wrap items-center gap-3">
            {existing ? (
                <Button tone="outline" size="sm" icon={Bookmark} isDisabled={unchanged} pending={update.isPending} onPress={keep}>
                    {fillTemplate(copy.update, { name: existing.name })}
                </Button>
            ) : (
                <Button tone="outline" size="sm" icon={Bookmark} isDisabled={!searches.data} onPress={() => setOpen(true)}>
                    {copy.open}
                </Button>
            )}
            <Link href={appRoutes.saved()} className={`${QUIET_LINK} inline-flex min-h-11 items-center text-xs`}>
                {copy.manageLink}
            </Link>
            {open && searches.data ? (
                <SaveSearchDialog
                    isOpen
                    onOpenChange={setOpen}
                    query={query}
                    smsAvailable={searches.data.smsAvailable}
                    onSaved={(searchId) => {
                        setOpen(false);
                        onSaved(searchId);
                    }}
                />
            ) : null}
        </div>
    );
}

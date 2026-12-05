"use client";
import { ViewOff } from "@carbon/icons-react";
import { watchedColumns } from "@/components/common/watched-columns";
import ButtonLink from "@/components/ui/button-link";
import DataTable from "@/components/ui/data-table";
import IconButton from "@/components/ui/icon-button";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import type { WatchedLoadDto } from "@/lib/contract/schemas";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useCurrentPath } from "@/lib/hooks/use-current-path";
import { useWatchedLoads, useWatchLoad } from "@/lib/hooks/use-saved";
import { withBack } from "@/lib/navigation/back";
import { fillTemplate } from "@/lib/utils/fill-template";

const { watched: copy } = SAVED_COPY;

export default function WatchedLoads() {
    const watched = useWatchedLoads();
    const watch = useWatchLoad();
    const announce = useAnnounce();
    const back = useCurrentPath();
    const rows = watched.data?.items ?? [];

    const unwatch = (loadId: string) =>
        watch.mutate(
            { loadId, watched: false },
            {
                onSuccess: () => announce({ message: fillTemplate(copy.unwatched, { load: loadId }) }),
                onError: () => announce({ message: copy.failed, tone: "assertive" }),
            },
        );

    const action = (load: WatchedLoadDto) => (
        <span className="flex items-center justify-end gap-2">
            {load.availability === "open" ? (
                <ButtonLink href={withBack(appRoutes.bookLoad(load.loadId), back)} tone="outline" size="sm">
                    {copy.book}
                </ButtonLink>
            ) : load.availability === "bookedByYou" ? (
                <ButtonLink href={appRoutes.load(load.loadId)} tone="outline" size="sm">
                    {copy.open}
                </ButtonLink>
            ) : null}
            <IconButton icon={ViewOff} label={fillTemplate(copy.unwatch, { load: load.loadId })} size="sm" onPress={() => unwatch(load.loadId)} />
        </span>
    );

    return (
        <DataTable
            caption={copy.label}
            count={rows.length}
            note={watched.data ? fillTemplate(copy.count, { count: String(rows.length), limit: String(watched.data.limit) }) : undefined}
            columns={watchedColumns(action)}
            rows={rows}
            rowKey={({ loadId }) => loadId}
            rowLabel={({ loadId, origin, destination }) => `${loadId} ${origin.city} ${destination.city}`}
            loading={watched.isPending}
            failed={watched.isError}
            onRetry={() => void watched.refetch()}
            empty={
                <div className="flex flex-col gap-1">
                    <p className="text-text text-sm">{copy.emptyTitle}</p>
                    <p className="text-text-secondary text-xs">{copy.emptyBody}</p>
                </div>
            }
        />
    );
}

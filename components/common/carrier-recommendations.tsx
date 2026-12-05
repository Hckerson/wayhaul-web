"use client";
import { Search } from "@carbon/icons-react";
import CarrierRecommendation, { recommendationId } from "@/components/common/carrier-recommendation";
import SectionFailure from "@/components/common/section-failure";
import { useAnnounce } from "@/components/providers/announcer-provider";
import ButtonLink from "@/components/ui/button-link";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import type { RecommendedLoadDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { useCurrentPath } from "@/lib/hooks/use-current-path";
import { useRecommendedLoads } from "@/lib/hooks/use-fleet-plan";
import { useRecommendationActions } from "@/lib/hooks/use-recommendation-actions";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

const copy = CARRIER_COPY.recommended;

const FLEET_WIDE = {};

export default function CarrierRecommendations() {
    const query = useRecommendedLoads(FLEET_WIDE, true);
    const { dismiss, watch, drop } = useRecommendationActions();
    const announce = useAnnounce();
    const back = useCurrentPath();
    const items = query.data ?? [];
    const blocked = failureFrom(query.error)?.errorClass === "forbidden";

    const focusAfter = (loadId: string) => {
        const index = items.findIndex((item) => item.loadId === loadId);
        const next = items[index + 1] ?? items[index - 1];
        requestAnimationFrame(() => document.getElementById(next ? recommendationId(next.loadId) : recommendationId(""))?.focus());
    };

    const onDismiss = (item: RecommendedLoadDto) => {
        focusAfter(item.loadId);
        dismiss.mutate(item.loadId, { onSuccess: () => announce({ message: fillTemplate(copy.dismissed, { load: item.loadId }) }) });
    };

    const onWatch = (item: RecommendedLoadDto) =>
        watch.mutate(
            { loadId: item.loadId, watched: !item.watched },
            {
                onSuccess: ({ watched }) => announce({ message: fillTemplate(watched ? copy.watched : copy.unwatched, { load: item.loadId }) }),
                onError: (error) => {
                    const failure = failureFrom(error);
                    if (failure?.errorClass === "conflict") drop(item.loadId);
                    announce({ message: failure?.errorClass === "conflict" ? fillTemplate(copy.gone, { load: item.loadId }) : failure ? errorMessage(failure) : copy.gone });
                },
            },
        );

    const search = (
        <ButtonLink href={appRoutes.loadBoard()} tone="outline" size="sm" icon={Search} className="self-start">
            {copy.search}
        </ButtonLink>
    );

    return (
        <Panel label={copy.title}>
            <div id={recommendationId("")} tabIndex={-1} className="sr-only">
                {copy.title}
            </div>
            {blocked ? <p className="text-text-secondary text-sm text-pretty">{copy.blocked}</p> : null}
            {!query.data && query.isError && !blocked ? <SectionFailure label={copy.title} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} /> : null}
            {!query.data && !query.isError ? <Skeleton lines={4} /> : null}
            {query.data && items.length === 0 ? <p className="text-text-secondary text-sm">{copy.empty}</p> : null}
            {items.length > 0 ? (
                <ul className="divide-border border-border flex flex-col divide-y border-y">
                    {items.map((item) => (
                        <li key={item.loadId}>
                            <CarrierRecommendation item={item} back={back} onWatch={() => onWatch(item)} onDismiss={() => onDismiss(item)} />
                        </li>
                    ))}
                </ul>
            ) : null}
            {query.data || blocked ? search : null}
        </Panel>
    );
}

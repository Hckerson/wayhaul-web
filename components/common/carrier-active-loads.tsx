"use client";
import { Search } from "@carbon/icons-react";
import CarrierActiveLoad from "@/components/common/carrier-active-load";
import SectionFailure from "@/components/common/section-failure";
import { useSession } from "@/components/providers/session-provider";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import { can } from "@/lib/auth/capabilities";
import { CARRIER_DASHBOARD } from "@/lib/carrier/constants";
import { needsDriverHref } from "@/lib/carrier/loads";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { useCurrentPath } from "@/lib/hooks/use-current-path";
import { useLoadList } from "@/lib/hooks/use-load-list";
import { useNow } from "@/lib/hooks/use-now";
import { failureFrom } from "@/lib/utils/action-result";
import { pluralize } from "@/lib/utils/plural";

const copy = CARRIER_COPY.active;

const PARAMS = { status: CARRIER_DASHBOARD.activeStatuses.join(","), sort: "pickup" } as const;

export default function CarrierActiveLoads() {
    const list = useLoadList(PARAMS);
    const now = useNow();
    const back = useCurrentPath();
    const canAssign = can(useSession()?.roles ?? [], "assignLoad");
    const loads = list.data?.pages.flatMap((page) => page.items) ?? [];
    const total = list.data?.pages[0]?.total ?? 0;

    return (
        <Panel
            label={copy.title}
            aside={list.data ? <span className="text-text-muted text-xs">{pluralize(total, copy.count)}</span> : null}
            footer={
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <ButtonLink href={appRoutes.carrierLoads()} tone="link" size="inline">
                        {copy.all}
                    </ButtonLink>
                    <ButtonLink href={needsDriverHref(appRoutes.carrierLoads())} tone="link" size="inline">
                        {copy.needsDriver}
                    </ButtonLink>
                </div>
            }
        >
            {!list.data && list.isError ? <SectionFailure label={copy.title} failure={failureFrom(list.error)} onRetry={() => void list.refetch()} /> : null}
            {!list.data && !list.isError ? <Skeleton lines={4} /> : null}
            {list.data && loads.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-text-secondary text-sm">{copy.empty}</p>
                    <ButtonLink href={appRoutes.loadBoard()} tone="outline" size="sm" icon={Search}>
                        {copy.find}
                    </ButtonLink>
                </div>
            ) : null}
            {loads.length > 0 ? (
                <ul className="divide-border border-border -mb-3 flex flex-col divide-y border-t">
                    {loads.map((load) => (
                        <li key={load.id}>
                            <CarrierActiveLoad load={load} now={now} back={back} canAssign={canAssign} />
                        </li>
                    ))}
                </ul>
            ) : null}
            {list.hasNextPage ? (
                <Button tone="ghost" size="sm" className="self-start" pending={list.isFetchingNextPage} onPress={() => void list.fetchNextPage()}>
                    {copy.more}
                </Button>
            ) : null}
        </Panel>
    );
}

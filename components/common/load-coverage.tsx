"use client";
import ButtonLink from "@/components/ui/button-link";
import Panel from "@/components/ui/panel";
import { useSession } from "@/components/providers/session-provider";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import type { LoadDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { LOAD_RECORD_COPY } from "@/lib/data/loads/record-copy";
import { useBids } from "@/lib/hooks/use-bids";
import { useLoadTimeline } from "@/lib/hooks/use-load-timeline";
import { useLoad } from "@/lib/hooks/use-loads";
import { useNow } from "@/lib/hooks/use-now";
import { recentAge } from "@/lib/loads/timeline";
import { stopMoment } from "@/lib/loads/view";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    initial: LoadDto;
}

const { coverage: copy } = LOAD_RECORD_COPY;

export default function LoadCoverage({ initial }: Props) {
    const { data: load = initial } = useLoad(initial.id, initial);
    const posted = load.status === "Posted";
    const history = useLoadTimeline(load.id, "status", posted);
    const now = useNow();
    const shipper = hasAnyRole(useSession()?.roles ?? [], ROLE_GROUPS.shipper);
    const bids = useBids(load.id, posted && shipper);
    const count = bids.data?.items.length ?? null;

    if (!posted) return null;

    const event = history.data?.pages.flatMap((page) => page.items).find((item) => item.toStatus === "Posted");
    const time = event ? (recentAge(event.occurredAt, now) ?? stopMoment(event.occurredAt, load.stops[0].facility.timeZone)) : null;

    return (
        <Panel label={copy.label} aside={<StatusLabel label={copy.status} tone="live" pulse />}>
            <p className="text-text-secondary text-xs">{time ? fillTemplate(copy.posted, { time }) : copy.waiting}</p>
            {shipper && count !== null ? (
                count > 0 ? (
                    <ButtonLink href={appRoutes.bids(load.id)} tone="outline" size="sm" className="self-start">
                        {pluralize(count, BIDS_COPY.coverage.compare)}
                    </ButtonLink>
                ) : (
                    <p className="text-text-muted text-xs">{BIDS_COPY.coverage.none}</p>
                )
            ) : null}
        </Panel>
    );
}

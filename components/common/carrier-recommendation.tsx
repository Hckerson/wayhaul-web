import { Close, View, ViewFilled } from "@carbon/icons-react";
import LaneLabel from "@/components/common/lane-label";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import IconButton from "@/components/ui/icon-button";
import { appRoutes } from "@/lib/app-routes";
import type { RecommendedLoadDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { CURRENCY } from "@/lib/loads/constants";
import { placeLabel, shortMoment } from "@/lib/loads/shipments";
import { withBack } from "@/lib/navigation/back";
import { dayName } from "@/lib/tracking/view";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { grouped } from "@/lib/utils/format-number";

interface Props {
    item: RecommendedLoadDto;
    back: string;
    onWatch: () => void;
    onDismiss: () => void;
}

const copy = CARRIER_COPY.recommended;

export const recommendationId = (loadId: string) => `recommendation-${loadId}`;

const whyOf = (item: RecommendedLoadDto) =>
    [
        fillTemplate(copy.why, { truck: item.truckLabel, city: item.emptyPlace.city, day: dayName(item.emptyAt, item.timeZone) }),
        item.reasons.includes("nearEmpty") ? fillTemplate(copy.near, { miles: grouped(item.emptyMiles) }) : null,
        item.reasons.includes("onTime") ? copy.onTime : null,
    ]
        .filter(Boolean)
        .join(", ");

export default function CarrierRecommendation({ item, back, onWatch, onDismiss }: Props) {
    const perMile = item.loadedMiles > 0 ? Math.round(item.rateCents / item.loadedMiles) : null;

    return (
        <div id={recommendationId(item.loadId)} tabIndex={-1} className="flex flex-col gap-2 py-3 outline-none">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <LaneLabel origin={placeLabel(item.origin)} destination={placeLabel(item.destination)} />
                    <p className="text-text-secondary text-xs">
                        {[fillTemplate(copy.pickup, { time: shortMoment(item.pickupStart, item.timeZone) }), LOAD_COPY.equipment[item.equipment], fillTemplate(copy.miles, { miles: grouped(item.loadedMiles) })].join(" · ")}
                    </p>
                </div>
                <div className="flex shrink-0 items-start gap-2">
                    <div className="flex flex-col items-end">
                        <p className="text-text font-mono text-sm tabular-nums">{formatMoney(item.rateCents, CURRENCY)}</p>
                        {perMile !== null ? <p className="text-text-muted font-mono text-xs tabular-nums">{fillTemplate(copy.perMile, { rate: formatMoney(perMile, CURRENCY) })}</p> : null}
                    </div>
                    <IconButton label={fillTemplate(copy.dismiss, { load: item.loadId })} icon={Close} tone="ghost" size="sm" onPress={onDismiss} />
                </div>
            </div>
            <p className="text-text-muted text-xs text-pretty">{whyOf(item)}</p>
            <div className="flex flex-wrap items-center gap-2">
                <ButtonLink href={withBack(appRoutes.bookLoad(item.loadId), back)} tone="ink" size="sm">
                    {copy.book}
                </ButtonLink>
                <Button tone="ghost" size="sm" icon={item.watched ? ViewFilled : View} onPress={onWatch}>
                    {item.watched ? copy.watching : copy.watch}
                </Button>
            </div>
        </div>
    );
}

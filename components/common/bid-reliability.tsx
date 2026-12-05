import type { BidDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const { table: copy } = BIDS_COPY;

export default function BidReliability({ scorecard }: Pick<BidDto, "scorecard">) {
    if (!scorecard) return null;
    if (scorecard.onTimePercent === null) return <span className="text-text-muted text-xs">{fillTemplate(copy.withheld, { count: String(scorecard.deliveredLoads) })}</span>;
    const ratings = pluralize(scorecard.ratingCount, copy.ratings);
    const rating = scorecard.rating?.toFixed(1);
    return (
        <span className="flex flex-col gap-0.5 text-xs">
            <span className="text-text">{fillTemplate(copy.onTime, { percent: String(scorecard.onTimePercent) })}</span>
            {rating ? (
                <span className="text-text-secondary">
                    <span aria-hidden>{fillTemplate(copy.rating, { rating, count: ratings })}</span>
                    <span className="sr-only">{fillTemplate(copy.ratingSpoken, { rating, count: ratings })}</span>
                </span>
            ) : null}
            <span className="text-text-muted">{pluralize(scorecard.loadsWithYou, copy.withYou)}</span>
        </span>
    );
}

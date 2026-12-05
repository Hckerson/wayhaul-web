import type { Ref } from "react";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import type { BidDto } from "@/lib/contract/schemas";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    bid: BidDto;
    reference: string;
    ref?: Ref<HTMLDivElement>;
}

const { booked: copy } = BIDS_COPY;

export default function BidBooked({ bid, reference, ref }: Props) {
    return (
        <div ref={ref} tabIndex={-1} role="status" className="border-success flex flex-col gap-3 border-l-2 py-1 pl-4 outline-none sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
                <p className="text-text text-lg">{fillTemplate(copy.title, { reference, carrier: bid.carrier.name })}</p>
                <p className="text-text-secondary text-xs">
                    <span className="text-text font-mono tabular-nums">{formatMoney(bid.amountCents, bid.currency)}</span> · {copy.body}
                </p>
            </div>
            <ButtonLink href={appRoutes.load(reference)} tone="outline" size="sm" className="self-start">
                {copy.open}
            </ButtonLink>
        </div>
    );
}

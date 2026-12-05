"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import BidHistory from "@/components/common/bid-history";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Countdown from "@/components/ui/countdown";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import StatusLabel from "@/components/ui/status-label";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import { OPEN_BIDS } from "@/lib/bids/constants";
import { STATE_TONES } from "@/lib/bids/view";
import type { BidDto } from "@/lib/contract/schemas";
import { CARRIER_BID_COPY as copy } from "@/lib/data/bids/carrier-copy";
import { BIDS_COPY } from "@/lib/data/bids/copy";
import { useCarrierBidActions } from "@/lib/hooks/use-bids";
import type { CarrierBidDecision } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { centsFrom, formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    bid: BidDto;
    onAgain: () => void;
}

export default function CarrierBidStatus({ bid, onAgain }: Props) {
    const fieldId = useId();
    const { respond } = useCarrierBidActions(bid.loadId);
    const announce = useAnnounce();
    const [key, setKey] = useState(nanoid);
    const [asking, setAsking] = useState<CarrierBidDecision | null>(null);
    const [amount, setAmount] = useState("");
    const money = (cents: number) => formatMoney(cents, bid.currency);
    const cents = centsFrom(amount);
    const range = bid.range;
    const inRange = cents !== null && range !== null && cents >= range.minCents && cents <= range.maxCents;
    const open = OPEN_BIDS.includes(bid.state);
    const theirTurn = bid.state === "Countered";
    const failure = respond.isError ? failureFrom(respond.error) : null;
    const words = { reference: bid.loadId, amount: money(bid.amountCents) };

    const act = (action: CarrierBidDecision) =>
        respond.mutate(
            { bidId: bid.id, input: { action, version: bid.version, idempotencyKey: key, amountCents: action === "counter" && cents !== null ? cents : undefined } },
            {
                onSuccess: () => {
                    setAsking(null);
                    setAmount("");
                    setKey(nanoid());
                    announce({ message: fillTemplate(copy.done[action], words) });
                },
                onError: () => setAsking(null),
            },
        );

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <StatusLabel label={copy.state[bid.state]} tone={STATE_TONES[bid.state]} pulse={theirTurn} />
                {open ? (
                    <span className="text-text-muted flex items-baseline gap-1.5 text-xs">
                        {copy.expires} <Countdown deadline={bid.expiresAt} format="words" label={copy.expires} />
                    </span>
                ) : null}
            </div>
            <p className="flex items-baseline justify-between gap-3">
                <span className="text-text-muted text-xs">{theirTurn ? copy.theirs : copy.yours}</span>
                <span className="text-text font-mono text-2xl tabular-nums">{money(bid.amountCents)}</span>
            </p>
            <p className="text-text-muted text-xs">{fillTemplate(copy.round, { round: String(bid.round), max: String(bid.maxRounds) })}</p>
            <BidHistory bid={bid} you="carrier" them={BIDS_COPY.history.shipper} />
            {failure ? (
                <p role="alert" className="text-error text-xs">
                    {errorMessage(failure)}
                </p>
            ) : null}
            {theirTurn && range ? (
                <Field id={`${fieldId}-counter`} label={copy.counterAmount} hint={fillTemplate(copy.hint, { min: money(range.minCents), max: money(range.maxCents) })}>
                    {(control) => <Input {...control} inputMode="decimal" unit="$" value={amount} onChange={(event) => setAmount(event.target.value)} />}
                </Field>
            ) : null}
            <div className="flex flex-wrap gap-2">
                {theirTurn ? (
                    <Button tone="ink" size="sm" className="min-h-11" onPress={() => setAsking("accept")}>
                        {fillTemplate(copy.accept, words)}
                    </Button>
                ) : null}
                {theirTurn && range ? (
                    <Button tone="outline" size="sm" className="min-h-11" isDisabled={!inRange} pending={respond.isPending && respond.variables?.input.action === "counter"} onPress={() => act("counter")}>
                        {copy.counterSend}
                    </Button>
                ) : null}
                {open ? (
                    <Button tone="quiet" size="sm" className="min-h-11" onPress={() => setAsking("withdraw")}>
                        {copy.withdraw}
                    </Button>
                ) : bid.state === "Accepted" ? (
                    <ButtonLink href={appRoutes.load(bid.loadId)} tone="outline" size="sm">
                        {copy.open}
                    </ButtonLink>
                ) : (
                    <Button tone="outline" size="sm" className="min-h-11" onPress={onAgain}>
                        {copy.again}
                    </Button>
                )}
            </div>
            <ConfirmDialog
                isOpen={asking === "accept" || asking === "withdraw"}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setAsking(null);
                }}
                kicker={bid.loadId}
                title={asking === "withdraw" ? copy.withdrawTitle : copy.acceptTitle}
                consequence={fillTemplate(asking === "withdraw" ? copy.withdrawBody : copy.acceptBody, words)}
                confirmLabel={asking === "withdraw" ? copy.withdraw : fillTemplate(copy.accept, words)}
                cancelLabel={copy.keep}
                destructive={asking === "withdraw"}
                pending={respond.isPending}
                onConfirm={() => asking && act(asking)}
            />
        </div>
    );
}

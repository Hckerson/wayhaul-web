import type { QuoteRequestDto } from "@/lib/contract/schemas";
import type { DeclineReason, QuoteRequestReason } from "@/lib/types";

export const CUSTOM_QUOTE_COPY = {
    label: "Custom quote",
    offer: {
        unavailable: "Instant pricing is down right now. Operations can price this load for you.",
        lowConfidence: "This lane has thin market data, so the instant price is only a rough guide. Operations can price it properly.",
        unserviceable: "This lane can't be priced instantly. Operations can price it for you.",
    } satisfies Record<QuoteRequestReason, string>,
    promise: "They answer within {hours} hours, and you're notified either way.",
    ask: "Ask for a custom quote",
    note: "Note for operations",
    noteHint: "Optional. Anything that changes the price, like a dock closing time or tarps.",
    send: "Send request",
    sending: "Requesting a quote…",
    cancel: "Cancel",
    statuses: {
        requested: "Requested. Operations will answer by {time}.",
        priced: "Priced by operations. Valid until {time}.",
        declined: "Operations declined this request: {reason}.",
        withdrawn: "You withdrew the custom quote request.",
        lapsed: "The custom quote expired at {time}. Ask again and operations will see the previous price.",
        accepted: "Posted on the custom quote.",
        void: "You changed the load after it was priced, so the custom quote no longer applies.",
    } satisfies Record<QuoteRequestDto["status"], string>,
    overdue: "This is taking longer than promised. Operations were alerted and will answer as soon as they can.",
    declineReasons: {
        noCapacity: "no capacity on this lane",
        outsideNetwork: "the lane is outside our network",
        freightRestricted: "we can't move this freight",
        datesUnworkable: "we can't meet these dates",
        other: "see their message",
    } satisfies Record<DeclineReason, string>,
    accessorials: "Priced to include: {text}",
    withdraw: "Withdraw request",
    again: "Ask again",
    timeLeft: "Time left for operations to answer",
    notNeeded: "This lane can be priced instantly, so a custom quote isn't needed.",
    asOf: "Status as of {age}.",
    taken: "A custom quote request is already open for this load.",
    announce: { sent: "Custom quote requested.", priced: "Operations priced your load at {amount}.", withdrawn: "Custom quote request withdrawn." },
    confirm: {
        title: "Withdraw the custom quote request",
        consequence: "Operations stop working on it, and a price they've already sent can no longer be used. You can ask again later.",
        confirm: "Withdraw request",
        cancel: "Keep request",
    },
} as const;

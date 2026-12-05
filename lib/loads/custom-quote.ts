import { appRoutes } from "@/lib/app-routes";
import type { LoadQuoteDto, NotificationDto, QuoteRequestDto } from "@/lib/contract/schemas";
import { POST_PARAMS, windowStarted } from "@/lib/loads/posting";
import type { LaneEntries, QuoteRequestReason } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";
import { queryString } from "@/lib/utils/query-string";

export const QUOTE_EVENTS: readonly NotificationDto["event"][] = ["quotePriced", "quoteDeclined"];

export const draftQuoteHref = (draftId: string) => `${appRoutes.postLoad()}${queryString({ [POST_PARAMS.draft]: draftId, [POST_PARAMS.step]: "quote" })}`;

export const OPEN_STATUSES: readonly QuoteRequestDto["status"][] = ["requested", "priced"];

export const reasonFor = (quote: LoadQuoteDto | null, problem: QuoteRequestReason | null): QuoteRequestReason | null =>
    problem ?? (quote?.confidence === "low" ? "lowConfidence" : null);

export const unpricedReason = (error: unknown, lane: LaneEntries, now: number): QuoteRequestReason | null => {
    const errorClass = failureFrom(error)?.errorClass;
    if (errorClass === "unavailable") return "unavailable";
    return errorClass === "validation" && !windowStarted(lane, now) ? "unserviceable" : null;
};

export const customQuoteOf = (requests: readonly QuoteRequestDto[] | undefined, quote: LoadQuoteDto | null) =>
    requests?.find((request) => request.quote !== null && request.quote.id === quote?.id) ?? null;

import type { z } from "zod";
import type { LoadQuoteDto, PlaceDto, QuoteOwnerDto, QuoteRequestDto, RateEstimateDto, TrendPointDto } from "@/lib/contract/schemas";
import type { DECLINE_REASONS, QUOTE_DUE, QUOTE_STATUSES } from "@/lib/ops/constants";
import type { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import type { laneQuerySchema } from "@/lib/validations/lane";
import type { quoteDeskQuerySchema } from "@/lib/validations/quote-requests";

export type Equipment = (typeof EQUIPMENT_TYPES)[number];

export type LaneQuery = z.infer<typeof laneQuerySchema>;

export type LaneField = keyof LaneQuery;

export type LaneEntry = Record<LaneField, string>;

export type Place = PlaceDto;

export type RateEstimate = RateEstimateDto;

export type Confidence = RateEstimate["confidence"];

export type TrendPoint = TrendPointDto;

export type EstimateFailure =
    | { kind: "unresolved"; field: "origin" | "destination" }
    | { kind: "rate-limited"; wait: number }
    | { kind: "unavailable" }
    | { kind: "timeout" }
    | { kind: "server" };

export type QuoteRequestStatus = QuoteRequestDto["status"];

export type QuoteRequestReason = QuoteRequestDto["reason"];

export type DeclineReason = (typeof DECLINE_REASONS)[number];

export type QueueStatus = (typeof QUOTE_STATUSES)[number];

export type QueueDue = (typeof QUOTE_DUE)[number];

export type QuoteDeskQuery = z.infer<typeof quoteDeskQuerySchema>;

export interface QuoteDeskFilters {
    status: readonly QueueStatus[];
    equipment: readonly Equipment[];
    due: QueueDue | null;
}

export type StoredQuoteStatus = "requested" | "priced" | "declined" | "withdrawn";

export interface MockQuoteRequest {
    id: string;
    draftId: string;
    requestedBy: string;
    reason: QuoteRequestReason;
    instantConfidence: LoadQuoteDto["confidence"] | null;
    note: string | null;
    requestedAt: number;
    status: StoredQuoteStatus;
    owner: Omit<QuoteOwnerDto, "mine"> | null;
    version: number;
    quote: LoadQuoteDto | null;
    carrierPayCents: number | null;
    accessorials: string | null;
    declineReason: DeclineReason | null;
    declineMessage: string | null;
    answeredBy: string | null;
    answeredAt: number | null;
    changedBy: string | null;
    changedAt: number | null;
    keys: string[];
}

export interface MockQuoteRequestSeed {
    id: string;
    draftId: string;
    lane: readonly [string, string];
    equipment: Equipment;
    commodity: string;
    weightLb: number;
    pallets: number | null;
    tempF: readonly [number, number] | null;
    pickupInHours: number;
    requestedMinutesAgo: number;
    reason: QuoteRequestReason;
    instantConfidence: LoadQuoteDto["confidence"] | null;
    note: string | null;
    claimedByOther: boolean;
}


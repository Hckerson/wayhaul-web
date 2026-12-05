import { TIME_MS } from "@/lib/constants";
import type { DraftFreightDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_PRICING } from "@/lib/data/mocks/pricing";
import { MOCK_OTHER_AGENT, MOCK_QUOTE_REQUESTER, MOCK_QUOTE_REQUESTS } from "@/lib/data/mocks/quote-requests";
import { FLEET } from "@/lib/fleet/constants";
import { POSTING } from "@/lib/loads/posting";
import { freightStore } from "@/lib/mocks/freight-store";
import { freightFields, iso, postingDrafts, stopsOf } from "@/lib/mocks/posting-store";
import type { MockLoad, MockQuoteRequest, MockQuoteRequestSeed } from "@/lib/types";
import { milesApart } from "@/lib/utils/geo";

const pointOf = (facility: string): [number, number] => [MOCK_FACILITIES[facility].longitude, MOCK_FACILITIES[facility].latitude];

const seedDraft = ({ draftId, lane: [origin, destination], equipment, commodity, weightLb, pallets, tempF, pickupInHours, requestedMinutesAgo }: MockQuoteRequestSeed, now: number) => {
    const { loads } = freightStore();
    if (loads.has(draftId)) return;
    const freight: DraftFreightDto = { equipment, commodity, weightLb, pallets, tempMinF: tempF?.[0] ?? null, tempMaxF: tempF?.[1] ?? null, hazmat: false, unNumber: null, requirements: [], poNumber: null };
    const window = POSTING.windowMinutes * TIME_MS.minute;
    const pickup = now + pickupInHours * TIME_MS.hour;
    const transit = Math.ceil((milesApart(pointOf(origin), pointOf(destination)) * MOCK_PRICING.roadFactor) / FLEET.averageMph) * TIME_MS.hour;
    const created = iso(now - (requestedMinutesAgo + 5) * TIME_MS.minute);
    const stop = (facilityId: string, type: "pickup" | "delivery", opens: number) => ({ facilityId, type, windowStart: iso(opens), windowEnd: iso(opens + window), reference: null, instructions: null });
    const load: MockLoad = {
        id: draftId,
        status: "Draft",
        heldFrom: null,
        version: 1,
        shipper: "northline",
        carrier: null,
        driver: null,
        ...freightFields(freight),
        bolNumber: null,
        stops: stopsOf(draftId, [stop(origin, "pickup", pickup), stop(destination, "delivery", pickup + transit)]),
        charges: [],
        track: null,
        seededAt: now,
        createdAt: created,
        updatedAt: created,
    };
    loads.set(draftId, load);
    postingDrafts().set(draftId, { freight, quote: null, quotes: [] });
};

export const seedQuoteRequests = () => {
    const now = new Date().getTime();
    return new Map(
        MOCK_QUOTE_REQUESTS.map((spec): [string, MockQuoteRequest] => {
            seedDraft(spec, now);
            const { id, draftId, reason, instantConfidence, note, requestedMinutesAgo, claimedByOther } = spec;
            const requestedAt = now - requestedMinutesAgo * TIME_MS.minute;
            const request: MockQuoteRequest = {
                id,
                draftId,
                requestedBy: MOCK_QUOTE_REQUESTER,
                reason,
                instantConfidence,
                note,
                requestedAt,
                status: "requested",
                owner: claimedByOther ? { ...MOCK_OTHER_AGENT } : null,
                version: 1,
                quote: null,
                carrierPayCents: null,
                accessorials: null,
                declineReason: null,
                declineMessage: null,
                answeredBy: null,
                answeredAt: null,
                changedBy: null,
                changedAt: null,
                keys: [],
            };
            return [id, request];
        }),
    );
};

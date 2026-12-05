import { can } from "@/lib/auth/capabilities";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { ComparableLoadDto, MarketRangeDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_PRICING } from "@/lib/data/mocks/pricing";
import { MOCK_QUOTE_MARKET, MOCK_QUOTE_MESSAGES } from "@/lib/data/mocks/quote-requests";
import { QUOTE_DESK } from "@/lib/ops/constants";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { moneyOf } from "@/lib/mocks/load-views";
import { laneMiles } from "@/lib/mocks/posting-quote";
import { iso } from "@/lib/mocks/posting-store";
import { draftOf, quoteRequests } from "@/lib/mocks/quote-request-store";
import type { Equipment, LoadStatus, MockLoad, MockStop } from "@/lib/types";
import { milesApart } from "@/lib/utils/geo";

const CENTS = 100;
const DELIVERED: readonly LoadStatus[] = ["Delivered", "PodVerified", "Invoiced", "Paid", "Closed"];

const pointOf = ({ facility }: MockStop): [number, number] => [MOCK_FACILITIES[facility].longitude, MOCK_FACILITIES[facility].latitude];
const near = (first: MockStop, second: MockStop) => milesApart(pointOf(first), pointOf(second)) <= MOCK_QUOTE_MARKET.radiusMiles;
const ends = ({ stops }: MockLoad) => [stops[0], stops[stops.length - 1]] as const;

const marketOf = (equipment: Equipment, miles: number, now: number): MarketRangeDto => {
    const perMile = MOCK_PRICING.perMile[equipment];
    const mid = perMile * miles * CENTS;
    return {
        lowCents: Math.round(mid * (1 - MOCK_QUOTE_MARKET.spread)),
        highCents: Math.round(mid * (1 + MOCK_QUOTE_MARKET.spread)),
        perMileCents: Math.round(perMile * CENTS),
        source: MOCK_QUOTE_MARKET.source,
        asOf: iso(now - MOCK_QUOTE_MARKET.ageMinutes * TIME_MS.minute),
    };
};

const toComparable = (load: MockLoad): ComparableLoadDto => {
    const last = load.stops[load.stops.length - 1];
    const deliveredAt = last.arrivedAt ?? last.windowEnd;
    return {
        loadId: load.id,
        equipment: load.equipment,
        deliveredAt,
        miles: Math.round(laneMiles(load)),
        shipperPriceCents: moneyOf(load.charges, "shipper").totalCents,
        carrierPayCents: moneyOf(load.charges, "carrier").totalCents,
        onTime: Date.parse(deliveredAt) <= Date.parse(last.windowEnd),
    };
};

const comparablesFor = (draft: MockLoad) => {
    const [origin, destination] = ends(draft);
    return [...freightStore().loads.values()]
        .filter((load) => load.id !== draft.id && load.equipment === draft.equipment && DELIVERED.includes(load.status))
        .filter((load) => near(ends(load)[0], origin) && near(ends(load)[1], destination))
        .map(toComparable)
        .sort((first, second) => Date.parse(second.deliveredAt) - Date.parse(first.deliveredAt))
        .slice(0, QUOTE_DESK.comparablesMax);
};

export const laneEvidence = withCaller(({ path }, { requestId }, caller) => {
    if (!can(caller.user.roles, "priceQuotes")) return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
    const request = quoteRequests().get(requestId);
    const draft = request ? draftOf(request) : null;
    if (!request || !draft) return fail(HTTP_STATUS.notFound, MOCK_QUOTE_MESSAGES.missing, path);
    const market = request.reason === "unavailable" ? null : marketOf(draft.equipment, laneMiles(draft), new Date().getTime());
    return ok(HTTP_STATUS.ok, { market, comparables: comparablesFor(draft) });
});

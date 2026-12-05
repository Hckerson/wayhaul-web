import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { RecommendedLoadDto } from "@/lib/contract/schemas";
import { MOCK_RECOMMENDATIONS } from "@/lib/data/mocks/carrier-dashboard";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_STANDING } from "@/lib/data/mocks/standing";
import { FLEET } from "@/lib/fleet/constants";
import { carrierMarks, marksOf } from "@/lib/mocks/carrier-marks";
import { carrierLoads, spanOf } from "@/lib/mocks/fleet-entries";
import { fleetCarrier } from "@/lib/mocks/fleet-plan";
import { fleetStore } from "@/lib/mocks/fleet-store";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { moneyOf } from "@/lib/mocks/load-views";
import { laneMiles } from "@/lib/mocks/posting-quote";
import type { MockLoad, MockTruck } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { milesApart } from "@/lib/utils/geo";
import { queryOf } from "@/lib/validations/freight";
import { recommendationQuerySchema } from "@/lib/validations/fleet";

interface Empty {
    truck: MockTruck;
    facility: string;
    at: number;
    until: number;
}

const settings = MOCK_RECOMMENDATIONS;
const HOUR = TIME_MS.hour;

const pickupOf = (load: MockLoad) => Date.parse(load.stops[0].windowStart);

const emptyOf = (truck: MockTruck, from: number, before: number, horizon: number): Empty => {
    const lastDrop = carrierLoads(truck.carrier)
        .filter((load) => load.truck === truck.id && spanOf(load).to <= before)
        .sort((first, second) => spanOf(second).to - spanOf(first).to)[0];
    const at = lastDrop ? Math.max(from, spanOf(lastDrop).to) : from;
    return { truck, facility: lastDrop ? lastDrop.stops[lastDrop.stops.length - 1].facility : truck.home, at, until: at + horizon };
};

const reasonsOf = (emptyMiles: number, lead: number) => {
    const reasons: RecommendedLoadDto["reasons"] = ["equipment"];
    if (emptyMiles <= settings.nearMiles) reasons.push("nearEmpty");
    if (lead <= settings.onTimeHours * HOUR) reasons.push("onTime");
    return reasons;
};

const toRecommendation = (load: MockLoad, { truck, facility, at }: Empty, watched: ReadonlySet<string>): RecommendedLoadDto => {
    const empty = MOCK_FACILITIES[facility];
    const first = MOCK_FACILITIES[load.stops[0].facility];
    const last = MOCK_FACILITIES[load.stops[load.stops.length - 1].facility];
    const emptyMiles = Math.round(milesApart([empty.longitude, empty.latitude], [first.longitude, first.latitude]));
    return {
        loadId: load.id,
        origin: { city: first.city, region: first.region },
        destination: { city: last.city, region: last.region },
        pickupStart: load.stops[0].windowStart,
        timeZone: first.timeZone,
        equipment: load.equipment,
        emptyMiles,
        rateCents: Math.round(moneyOf(load.charges, "shipper").totalCents * settings.offeredShare),
        loadedMiles: Math.round(laneMiles(load)),
        truckId: truck.id,
        truckLabel: fillTemplate(settings.truck, { unit: truck.unit }),
        emptyAt: new Date(at).toISOString(),
        emptyPlace: { city: empty.city, region: empty.region },
        reasons: reasonsOf(emptyMiles, pickupOf(load) - at),
        watched: watched.has(load.id),
    };
};

const matches = (empty: Empty, watched: ReadonlySet<string>) =>
    [...freightStore().loads.values()]
        .filter((load) => load.status === "Posted" && load.equipment === empty.truck.equipment)
        .filter((load) => pickupOf(load) >= empty.at - FLEET.windowMinHours * HOUR && pickupOf(load) <= empty.until)
        .map((load) => toRecommendation(load, empty, watched))
        .sort((first, second) => first.emptyMiles - second.emptyMiles);

const blocked = (carrier: string) => (MOCK_STANDING[carrier] ?? []).some((seed) => seed.severity === "blocking" && seed.capabilities.includes("book"));

export const recommendations = withCaller(({ path }, _params, caller) => {
    const query = recommendationQuerySchema.safeParse(queryOf(path));
    const carrier = fleetCarrier(caller);
    if (!query.success || carrier === undefined) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { dismissed, watched } = carrierMarks();
    const seen = marksOf(watched, caller.user.id);

    if (query.data.truck && query.data.from && query.data.to) {
        const truck = fleetStore().trucks.get(query.data.truck);
        if (!truck || (carrier !== null && truck.carrier !== carrier)) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
        const from = Date.parse(query.data.from);
        const empty = emptyOf(truck, from, from, Number.POSITIVE_INFINITY);
        return ok(HTTP_STATUS.ok, matches(empty, seen).slice(0, FLEET.recommendationLimit));
    }

    if (carrier === null) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    if (blocked(carrier)) return fail(HTTP_STATUS.forbidden, settings.blocked, path);
    const now = new Date().getTime();
    const hidden = marksOf(dismissed, caller.user.id);
    const best = new Map<string, RecommendedLoadDto>();
    [...fleetStore().trucks.values()]
        .filter((truck) => truck.carrier === carrier)
        .flatMap((truck) => matches(emptyOf(truck, now, Number.POSITIVE_INFINITY, settings.horizonHours * HOUR), seen).slice(0, settings.perTruck))
        .filter((item) => !hidden.has(item.loadId))
        .forEach((item) => {
            const known = best.get(item.loadId);
            if (!known || item.emptyMiles < known.emptyMiles) best.set(item.loadId, item);
        });
    return ok(HTTP_STATUS.ok, [...best.values()].sort((first, second) => first.emptyMiles - second.emptyMiles).slice(0, FLEET.recommendationLimit));
});

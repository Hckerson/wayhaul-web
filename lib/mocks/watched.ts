import { HTTP_STATUS } from "@/lib/constants";
import type { WatchedLoadDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { CURRENCY } from "@/lib/loads/constants";
import { carrierMarks, marksOf } from "@/lib/mocks/carrier-marks";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { boardCarrier, boardPlace, milesOf, payOf } from "@/lib/mocks/load-board";
import { heldFromCarrier } from "@/lib/mocks/tender-engine";
import { SAVED } from "@/lib/saved/constants";
import type { MockLoad } from "@/lib/types";

export const watchesOf = (userId: string) => marksOf(carrierMarks().watched, userId);

const availabilityOf = (load: MockLoad, carrier: string): WatchedLoadDto["availability"] => {
    if (load.status === "Posted" && !heldFromCarrier(load, carrier)) return "open";
    if (load.carrier === carrier) return "bookedByYou";
    return load.carrier ? "taken" : "closed";
};

const toWatched = (load: MockLoad, carrier: string): WatchedLoadDto => {
    const first = load.stops[0];
    const availability = availabilityOf(load, carrier);
    return {
        loadId: load.id,
        origin: boardPlace(first.facility),
        destination: boardPlace(load.stops[load.stops.length - 1].facility),
        pickupStart: first.windowStart,
        timeZone: MOCK_FACILITIES[first.facility].timeZone,
        equipment: load.equipment,
        carrierPayCents: availability === "open" || availability === "bookedByYou" ? payOf(load) : null,
        currency: CURRENCY,
        miles: milesOf(load),
        availability,
    };
};

export const listWatched = withCaller(({ path }, _params, caller) => {
    const carrier = boardCarrier(caller);
    if (!carrier) return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
    const loads = freightStore().loads;
    const items = [...watchesOf(caller.user.id)]
        .reverse()
        .flatMap((loadId) => {
            const load = loads.get(loadId);
            return load ? [toWatched(load, carrier)] : [];
        });
    return ok(HTTP_STATUS.ok, { items, limit: SAVED.watchLimit, checkedAt: new Date().toISOString() });
});

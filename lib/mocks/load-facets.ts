import { HTTP_STATUS } from "@/lib/constants";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { carrierDrivers } from "@/lib/mocks/fleet-entries";
import { fleetCarrier } from "@/lib/mocks/fleet-plan";
import { sees, withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { ok } from "@/lib/mocks/http";
import { deliveryOf, pickupOf } from "@/lib/mocks/load-query";

const places = (facilities: readonly string[]) => {
    const unique = new Map(facilities.map((key) => [`${MOCK_FACILITIES[key].city}|${MOCK_FACILITIES[key].region}`, MOCK_FACILITIES[key]]));
    return [...unique.values()].map(({ city, region }) => ({ city, region })).sort((first, second) => first.city.localeCompare(second.city));
};

export const loadFacets = withCaller((_request, _params, caller) => {
    const loads = [...freightStore().loads.values()].filter(sees(caller));
    const parties = (ids: readonly string[]) =>
        [...new Set(ids)].map((id) => ({ id, name: MOCK_ORGANISATIONS[id].name })).sort((first, second) => first.name.localeCompare(second.name));
    const carrier = fleetCarrier(caller);

    return ok(HTTP_STATUS.ok, {
        carriers: parties(loads.flatMap((load) => (load.carrier ? [load.carrier] : []))),
        shippers: carrier ? parties(loads.map((load) => load.shipper)) : [],
        drivers: carrier ? carrierDrivers(carrier).map(({ id, name }) => ({ id, name })).sort((first, second) => first.name.localeCompare(second.name)) : [],
        origins: places(loads.map((load) => pickupOf(load).facility)),
        destinations: places(loads.map((load) => deliveryOf(load).facility)),
    });
});

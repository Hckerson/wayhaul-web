import { routes } from "@/lib/contract/routes";
import { archiveFacility, createFacility, findFacility, geocodeAddress, listFacilities, removeFacility, updateFacility } from "@/lib/mocks/facilities";
import { pathOf } from "@/lib/mocks/match-route";
import type { MockHandler } from "@/lib/types";

export const FACILITY_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.facilitiesFindAll())}`]: listFacilities,
    [`POST ${routes.facilitiesCreate()}`]: createFacility,
    [`GET ${pathOf(routes.facilitiesGeocode({ line1: "", city: "", region: "" }))}`]: geocodeAddress,
    [`GET ${routes.facilitiesFindOne(":facilityId")}`]: findFacility,
    [`POST ${routes.facilitiesUpdate(":facilityId")}`]: updateFacility,
    [`POST ${routes.facilitiesArchive(":facilityId")}`]: archiveFacility,
    [`POST ${routes.facilitiesRemove(":facilityId")}`]: removeFacility,
};

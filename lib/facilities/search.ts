import type { FacilityFilters, FacilityListParams } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";
import { facilityParamSchema } from "@/lib/validations/facilities";

type SearchParams = Record<string, string | string[] | undefined>;

export const NO_FACILITY_FILTERS: FacilityFilters = { type: null, city: null, archived: false };

const valueOf = (raw: SearchParams, key: string) => {
    const value = raw[key];
    return typeof value === "string" ? value : undefined;
};

export const parseFacilitySearch = (raw: SearchParams) => {
    const { shape } = facilityParamSchema;
    const type = shape.type.safeParse(valueOf(raw, "type"));
    const city = shape.city.safeParse(valueOf(raw, "city"));
    const archived = shape.archived.safeParse(valueOf(raw, "archived"));
    const filters: FacilityFilters = { type: type.success ? type.data : null, city: city.success ? city.data : null, archived: archived.success };
    const reset = (["type", "city", "archived"] as const).some((key, index) => raw[key] !== undefined && ![type, city, archived][index].success);
    return { filters, reset };
};

export const facilityListParams = ({ type, city, archived }: FacilityFilters): FacilityListParams => ({
    type: type ?? undefined,
    city: city ?? undefined,
    archived: archived || undefined,
});

export const facilitiesQuery = (filters: FacilityFilters) => queryString(facilityListParams(filters));

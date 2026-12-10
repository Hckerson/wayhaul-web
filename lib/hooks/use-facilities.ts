import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { archiveFacility, createFacility, removeFacility, updateFacility } from "@/lib/actions/facilities";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { FacilityInputDto } from "@/lib/contract/schemas";
import type { FacilityListParams } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { facilityEnvelopeSchema, geocodeEnvelopeSchema } from "@/lib/validations/facilities";
import { facilitiesEnvelopeSchema } from "@/lib/validations/imports";

type GeocodeQuery = { line1: string; city: string; region: string; postalCode?: string };

export const facilityKeys = {
    all: ["facilities"] as const,
    list: (params: FacilityListParams = {}) => ["facilities", "list", params] as const,
    detail: (facilityId: string) => ["facilities", "detail", facilityId] as const,
};

export const useFacilities = (params: FacilityListParams = {}) =>
    useQuery({
        queryKey: facilityKeys.list(params),
        queryFn: async ({ signal }) => facilitiesEnvelopeSchema.parse(await local.get(apiRoutes.facilities(params), { signal })).data,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: true,
        ...READ_RETRY,
    });

export const useFacility = (facilityId: string | null) =>
    useQuery({
        queryKey: facilityKeys.detail(facilityId ?? ""),
        queryFn: async ({ signal }) => facilityEnvelopeSchema.parse(await local.get(apiRoutes.facility(facilityId ?? ""), { signal })).data,
        enabled: facilityId !== null,
        ...READ_RETRY,
    });

export const useAddressCheck = () =>
    useMutation({ mutationFn: async (query: GeocodeQuery) => geocodeEnvelopeSchema.parse(await local.get(apiRoutes.geocode(query))).data });

export const useFacilityActions = () => {
    const client = useQueryClient();
    const settle = () => client.invalidateQueries({ queryKey: facilityKeys.all });
    const save = useMutation({
        mutationFn: async ({ facilityId, version, input }: { facilityId: string | null; version: number; input: FacilityInputDto }) =>
            unwrap(facilityId ? await updateFacility(facilityId, { ...input, version }) : await createFacility(input)),
        onSuccess: settle,
    });
    const archive = useMutation({
        mutationFn: async ({ facilityId, version, archived }: { facilityId: string; version: number; archived: boolean }) => unwrap(await archiveFacility(facilityId, { version, archived })),
        onSuccess: settle,
    });
    const remove = useMutation({
        mutationFn: async ({ facilityId, version }: { facilityId: string; version: number }) => unwrap(await removeFacility(facilityId, { version })),
        onSuccess: settle,
    });
    return { save, archive, remove };
};

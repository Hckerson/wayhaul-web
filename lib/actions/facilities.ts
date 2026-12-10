"use server";
import { routes } from "@/lib/contract/routes";
import type { FacilityArchiveDto, FacilityInputDto, FacilityUpdateDto, FacilityVersionDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { facilityArchiveSchema, facilityEnvelopeSchema, facilityInputSchema, facilityRemovedEnvelopeSchema, facilityUpdateSchema, facilityVersionSchema } from "@/lib/validations/facilities";

export const createFacility = withSessionAction(async (_context, input: FacilityInputDto) => {
    const parsed = facilityInputSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.facilitiesCreate(), parsed.data, facilityEnvelopeSchema) : invalidInput();
});

export const updateFacility = withSessionAction(async (_context, facilityId: string, input: FacilityUpdateDto) => {
    const parsed = facilityUpdateSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.facilitiesUpdate(pathSegment(facilityId)), parsed.data, facilityEnvelopeSchema) : invalidInput();
});

export const archiveFacility = withSessionAction(async (_context, facilityId: string, input: FacilityArchiveDto) => {
    const parsed = facilityArchiveSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.facilitiesArchive(pathSegment(facilityId)), parsed.data, facilityEnvelopeSchema) : invalidInput();
});

export const removeFacility = withSessionAction(async (_context, facilityId: string, input: FacilityVersionDto) => {
    const parsed = facilityVersionSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.facilitiesRemove(pathSegment(facilityId)), parsed.data, facilityRemovedEnvelopeSchema) : invalidInput();
});

import type { z } from "zod";
import type { routes } from "@/lib/contract/routes";
import type { FacilityAppointmentDto, FacilityContactDto, FacilityDto, FacilityHoursDto } from "@/lib/contract/schemas";
import type { facilityFiltersSchema, facilityFormSchema } from "@/lib/validations/facilities";

export type FacilityType = FacilityDto["facilityType"];

export type FacilityDay = FacilityHoursDto["day"];

export type FacilityListParams = NonNullable<Parameters<typeof routes.facilitiesFindAll>[0]>;

export type FacilityFilters = z.infer<typeof facilityFiltersSchema>;

export type FacilityForm = z.infer<typeof facilityFormSchema>;

export interface MockFacilityDetail {
    version: number;
    facilityType: FacilityType;
    geocode: FacilityDto["geocode"];
    archived: boolean;
    hours: FacilityHoursDto[];
    appointment: FacilityAppointmentDto;
    instructions: string | null;
    contacts: FacilityContactDto[];
    updatedAt: number;
    updatedBy: string | null;
}

export type AddressStatus = "idle" | "verified" | "unverified" | "down" | "manual";

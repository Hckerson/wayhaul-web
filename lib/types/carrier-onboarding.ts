import type { AuthorityRecordDto, CarrierCompanyDto, CarrierStepDto, CompanyUploadRequestDto, ComplianceStatusDto } from "@/lib/contract/schemas";

export type CarrierStepId = CarrierStepDto["id"];
export type CarrierRegion = CarrierCompanyDto["regions"][number];

export interface MockRegistryRecord extends Omit<AuthorityRecordDto, "registeredAt"> {
    registeredYearsAgo: number;
    owner: string | null;
}

export interface MockCarrierSeed {
    saved: Partial<Record<CarrierStepId, { by: string; hoursAgo: number }>>;
    usdot?: string;
    company?: CarrierCompanyDto;
    signed?: boolean;
    payout?: { label: string; last4: string };
    compliance?: Pick<ComplianceStatusDto, "status" | "reasons"> & { outstanding?: ComplianceStatusDto["outstanding"]; expectedInHours: number };
    rival?: { by: string; company: CarrierCompanyDto };
}

export interface CarrierCompanyForm {
    contacts: { key: string; name: string; email: string; phone: string }[];
    fleetSize: string;
    equipment: CarrierCompanyDto["equipment"];
    lanes: string[];
    regions: CarrierRegion[];
}

export type CarrierCompanyField = "contacts" | "fleetSize" | "equipment" | "lanes" | "regions";

export interface QueuedUpload {
    id: string;
    owner: string;
    organisation: string;
    fileName: string;
    contentType: string;
    request: Omit<CompanyUploadRequestDto, "fileName" | "contentType" | "sizeBytes">;
    createdAt: number;
    failure: string | null;
}

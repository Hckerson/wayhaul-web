import type {
    ChargeDto,
    DocumentDto,
    EtaDto,
    ExportJobDto,
    FacilityPlaceDto,
    LoadEventDto,
    NotificationDto,
    PositionDto,
    StopDto,
} from "@/lib/contract/schemas";
import type { LoadStatus, RoleKey } from "./enums";
import type { Equipment } from "./quote";

export type ChargeParty = "shipper" | "carrier";

export interface MockFacility extends FacilityPlaceDto {
    organisation: string;
}

export interface MockStopSpec {
    facility: string;
    type: StopDto["type"];
    opensIn: number;
    arrived?: number;
    departed?: number;
    reference?: string;
    instructions?: string;
}

export interface MockTrackSpec {
    mph: number;
    silentMinutes?: number;
    source: PositionDto["source"];
    confidence: EtaDto["confidence"];
}

export interface MockLoadSpec {
    id: string;
    status: LoadStatus;
    heldFrom?: LoadStatus;
    shipper: string;
    carrier?: string;
    driver?: string;
    truck?: string;
    equipment: Equipment;
    commodity: string;
    weightLb: number;
    pallets?: number;
    tempF?: readonly [number, number];
    hazmat?: boolean;
    poNumber?: string;
    bolNumber?: string;
    priceCents: number;
    payCents: number;
    pendingCents?: number;
    stops: readonly MockStopSpec[];
    track?: MockTrackSpec;
    ageHours: number;
}

export interface MockStop extends Omit<StopDto, "facility"> {
    facility: string;
}

export interface MockCharge extends ChargeDto {
    party: ChargeParty;
}

export interface MockLoad {
    id: string;
    status: LoadStatus;
    heldFrom: LoadStatus | null;
    version: number;
    shipper: string;
    carrier: string | null;
    driver: string | null;
    equipment: Equipment;
    commodity: string;
    weightLb: number;
    pallets: number | null;
    tempMinF: number | null;
    tempMaxF: number | null;
    hazmat: boolean;
    poNumber: string | null;
    bolNumber: string | null;
    stops: MockStop[];
    charges: MockCharge[];
    track: MockTrackSpec | null;
    seededAt: number;
    importBatchId?: string;
    truck?: string | null;
    trackingSource?: "driverApp" | "eld";
    assignedAt?: string;
    createdAt: string;
    updatedBy?: string;
    updatedAt: string;
}

export interface MockLoadEvent extends LoadEventDto {
    loadId: string;
}

export interface MockTrackingLink {
    id: string;
    token: string;
    loadId: string;
    createdByName: string;
    createdAt: string;
    revokedAt: string | null;
}

export interface MockDocument extends DocumentDto {
    loadId: string;
}

export interface MockNotification extends NotificationDto {
    userId: string;
}

export interface MockExport {
    id: string;
    dataset: ExportJobDto["dataset"];
    userId: string;
    organisation: string | null;
    loadIds: readonly string[];
    createdAt: number;
    notified: boolean;
    format?: "csv" | "json";
    readerRoles?: readonly RoleKey[];
}

export interface MockCheckCall {
    loadId: string;
    requestedAt: string;
}

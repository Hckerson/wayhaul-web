import type { FleetPlaceDto, PostLoadRequestDto, TenderProgressDto, TenderRuleDto, TenderStepDto } from "@/lib/contract/schemas";

export type TenderStrategy = PostLoadRequestDto["strategy"];

export type TenderFallback = TenderRuleDto["fallback"];

export type TenderOutcome = TenderStepDto["outcome"];

export type TenderState = TenderProgressDto["state"];

export interface TenderRuleDraft {
    ruleId: string | null;
    version: number;
    origin: FleetPlaceDto | null;
    destination: FleetPlaceDto | null;
    carrierIds: string[];
    windowMinutes: string;
    fallback: TenderFallback;
}

export interface MockTenderRule {
    id: string;
    organisation: string;
    version: number;
    origin: FleetPlaceDto;
    destination: FleetPlaceDto;
    carriers: string[];
    windowMinutes: number;
    fallback: TenderFallback;
    updatedAt: number;
    updatedBy: string | null;
}

export interface MockTender {
    loadId: string;
    strategy: TenderStrategy;
    carriers: string[];
    windowMinutes: number;
    startedAt: number;
    declined: Map<string, number>;
    skippedAt: number | null;
    skippedBy: string | null;
}

export interface MockPreferred {
    addedAt: number;
    addedBy: string | null;
}

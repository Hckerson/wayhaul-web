import type { routes } from "@/lib/contract/routes";
import type { ExceptionDto, ExceptionHistoryDto, ExceptionItemDto, ExceptionResolutionDto } from "@/lib/contract/schemas";

export type ExceptionType = ExceptionItemDto["type"];

export type ExceptionSeverity = ExceptionItemDto["severity"];

export type ExceptionAction = ExceptionDto["allowedActions"][number];

export type ExceptionReason = ExceptionResolutionDto["reasonCode"];

export type ExceptionQuery = NonNullable<Parameters<typeof routes.exceptionsQueue>[0]>;

export type ExceptionFilters = { [Key in Exclude<keyof ExceptionQuery, "limit">]-?: NonNullable<ExceptionQuery[Key]> | null };

export interface MockDetection {
    type: ExceptionType;
    loadId: string;
    severity: ExceptionSeverity;
    rule: string;
    evidence: readonly string[];
    raisedAt: number;
    detentionCents: number | null;
}

export interface MockExceptionSeed extends Omit<MockDetection, "raisedAt"> {
    raisedHoursAgo: number;
}

export interface MockException extends MockDetection {
    id: string;
    owner: { id: string; name: string } | null;
    version: number;
    status: ExceptionItemDto["status"];
    history: ExceptionHistoryDto[];
    resolution: ExceptionResolutionDto | null;
    keys: string[];
}

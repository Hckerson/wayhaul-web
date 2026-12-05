import type { z } from "zod";
import type { routes } from "@/lib/contract/routes";
import type { SettlementRowDto } from "@/lib/contract/schemas";
import type { settlementFiltersSchema, settlementParamSchema } from "@/lib/validations/settlements";

export type SettlementStatus = SettlementRowDto["status"];

export type QuickPayReason = NonNullable<SettlementRowDto["quickPay"]["reason"]>;

export type SettlementListParams = NonNullable<Parameters<typeof routes.settlementsFindAll>[0]>;

export type SettlementFilters = z.infer<typeof settlementFiltersSchema>;

export type SettlementParam = keyof z.infer<typeof settlementParamSchema>;

export interface MockQuickPay {
    loadId: string;
    requestedAt: number;
    arrivesBy: number;
    feeCents: number;
}

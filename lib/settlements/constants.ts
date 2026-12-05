import type { SettlementListParams, SettlementStatus } from "@/lib/types";

export const SETTLEMENT_STATUSES = ["scheduled", "processing", "paid", "failed", "disputed"] as const satisfies readonly SettlementStatus[];

export const SETTLEMENT_TABS = ["all", ...SETTLEMENT_STATUSES] as const;

export const SETTLEMENT_SORTS = ["expected", "-expected", "paid", "-paid"] as const satisfies readonly NonNullable<SettlementListParams["sort"]>[];

export const SETTLEMENT_DATE_FIELDS = ["expected", "paid"] as const satisfies readonly NonNullable<SettlementListParams["dateField"]>[];

export const SETTLEMENTS = {
    pageSize: 50,
    maxPage: 200,
    quickPayMax: 100,
    remittanceMax: 500,
    idMax: 64,
} as const;

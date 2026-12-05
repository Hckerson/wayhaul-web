import type { routes } from "@/lib/contract/routes";
import type { AttentionItemDto, SettlementSummaryDto } from "@/lib/contract/schemas";

export type AttentionScope = Parameters<typeof routes.attentionList>[0]["scope"];

export type AttentionType = AttentionItemDto["type"];

export type AttentionAction = NonNullable<AttentionItemDto["action"]>;

export type SettlementBucket = SettlementSummaryDto["quickPay"];

export interface MockCarrierMarks {
    dismissed: Map<string, Set<string>>;
    watched: Map<string, Set<string>>;
}

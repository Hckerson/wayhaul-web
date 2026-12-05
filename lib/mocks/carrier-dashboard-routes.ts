import { routes } from "@/lib/contract/routes";
import { attentionList, dismissRecommendation, watchLoad } from "@/lib/mocks/carrier-dashboard";
import { pathOf } from "@/lib/mocks/match-route";
import { settlementSummary } from "@/lib/mocks/settlement-summary";
import { findSettlement, listSettlements, quickPayQuote, requestQuickPay, requestRemittances } from "@/lib/mocks/settlements";
import type { MockHandler } from "@/lib/types";

export const CARRIER_DASHBOARD_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.attentionList({ scope: "carrier" }))}`]: attentionList,
    [`GET ${routes.settlementsSummary()}`]: settlementSummary,
    [`GET ${pathOf(routes.settlementsFindAll())}`]: listSettlements,
    [`GET ${routes.settlementsFindOne(":settlementId")}`]: findSettlement,
    [`GET ${pathOf(routes.settlementsQuickPayQuote({ settlementIds: "" }))}`]: quickPayQuote,
    [`POST ${routes.settlementsRequestQuickPay()}`]: requestQuickPay,
    [`POST ${routes.settlementsRemittances()}`]: requestRemittances,
    [`POST ${routes.fleetDismissRecommendation(":loadId")}`]: dismissRecommendation,
    [`POST ${routes.loadBoardWatch(":loadId")}`]: watchLoad,
};

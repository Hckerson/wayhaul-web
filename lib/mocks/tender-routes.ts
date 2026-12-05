import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { declineTender, skipTender, tenderProgress } from "@/lib/mocks/tender-progress";
import { addPreferred, createRule, deleteRule, listPreferred, listRules, removePreferred, searchCarriers, updateRule } from "@/lib/mocks/tenders";
import type { MockHandler } from "@/lib/types";

export const TENDER_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.preferredCarriersFindAll()}`]: listPreferred,
    [`POST ${routes.preferredCarriersAdd()}`]: addPreferred,
    [`POST ${routes.preferredCarriersRemove(":carrierId")}`]: removePreferred,
    [`GET ${pathOf(routes.carriersSearch({ q: "" }))}`]: searchCarriers,
    [`GET ${routes.tenderRulesFindAll()}`]: listRules,
    [`POST ${routes.tenderRulesCreate()}`]: createRule,
    [`POST ${routes.tenderRulesUpdate(":ruleId")}`]: updateRule,
    [`POST ${routes.tenderRulesDelete(":ruleId")}`]: deleteRule,
    [`GET ${routes.tendersProgress(":loadId")}`]: tenderProgress,
    [`POST ${routes.tendersSkip(":loadId")}`]: skipTender,
    [`POST ${routes.tendersDecline(":loadId")}`]: declineTender,
};

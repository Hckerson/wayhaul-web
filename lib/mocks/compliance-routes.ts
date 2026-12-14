import { routes } from "@/lib/contract/routes";
import { listAuditLog } from "@/lib/mocks/audit-store";
import { decideVetting, readVetting, refreshVetting, reviewSignal } from "@/lib/mocks/carrier-vetting";
import { pathOf } from "@/lib/mocks/match-route";
import type { MockHandler } from "@/lib/types";

const CARRIER = ":carrierId";

export const COMPLIANCE_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.complianceVetting(CARRIER)}`]: readVetting,
    [`POST ${routes.complianceRefreshVetting(CARRIER)}`]: refreshVetting,
    [`POST ${routes.complianceReviewSignal(CARRIER, ":signalId")}`]: reviewSignal,
    [`POST ${routes.complianceDecide(CARRIER)}`]: decideVetting,
    [`GET ${pathOf(routes.auditList({ scope: "carrier" }))}`]: listAuditLog,
};

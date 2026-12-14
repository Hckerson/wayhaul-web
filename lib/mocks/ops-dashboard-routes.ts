import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { coverageRisk, exceptionSummary, retender } from "@/lib/mocks/ops-dashboard";
import { trackingHealth } from "@/lib/mocks/ops-tracking";
import type { MockHandler } from "@/lib/types";

export const OPS_DASHBOARD_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.opsExceptionSummary()}`]: exceptionSummary,
    [`GET ${pathOf(routes.opsCoverageRisk())}`]: coverageRisk,
    [`POST ${routes.opsRetender()}`]: retender,
    [`GET ${routes.opsTrackingHealth()}`]: trackingHealth,
};

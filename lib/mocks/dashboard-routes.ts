import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { shipperMetrics } from "@/lib/mocks/metrics";
import { shipperOnboarding } from "@/lib/mocks/onboarding";
import type { MockHandler } from "@/lib/types";

export const DASHBOARD_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.metricsGet())}`]: shipperMetrics,
    [`GET ${routes.organisationsOnboarding()}`]: shipperOnboarding,
};

import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { metricsByScope } from "@/lib/mocks/ops-throughput";
import { shipperOnboarding } from "@/lib/mocks/onboarding";
import type { MockHandler } from "@/lib/types";

export const DASHBOARD_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.metricsGet())}`]: metricsByScope,
    [`GET ${routes.organisationsOnboarding()}`]: shipperOnboarding,
};

import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { MetricDto } from "@/lib/contract/schemas";
import { MOCK_AGENT_ACTIVITY, MOCK_OPS_DASHBOARD } from "@/lib/data/mocks/ops-dashboard";
import { CURRENCY } from "@/lib/loads/constants";
import { exceptionStore } from "@/lib/mocks/exception-store";
import { FINANCE_METRICS } from "@/lib/mocks/finance-metrics";
import { withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { shipperMetrics } from "@/lib/mocks/metrics";
import { AGENT_METRIC_PERIODS, OPS_ACTOR_ROLES, OPS_DASHBOARD } from "@/lib/ops/constants";
import type { MockHandler, MockUser } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";

interface Work {
    claimedAt: number;
    resolvedAt: number | null;
}

const SPANS = { shift: OPS_DASHBOARD.shiftHours * TIME_MS.hour, "7d": OPS_DASHBOARD.weekDays * TIME_MS.day } as const;

const workOf = (user: MockUser, now: number): Work[] => {
    const seeded = (MOCK_AGENT_ACTIVITY[user.id] ?? []).map(({ claimedMinutesAgo, resolvedMinutesAgo }) => ({
        claimedAt: now - claimedMinutesAgo * TIME_MS.minute,
        resolvedAt: resolvedMinutesAgo === null ? null : now - resolvedMinutesAgo * TIME_MS.minute,
    }));
    const live = [...exceptionStore(now).values()].flatMap(({ history }) => {
        const claims = history.filter((entry) => entry.kind === "claimed" && entry.byName === user.name);
        const resolved = history.find((entry) => entry.kind === "resolved" && entry.byName === user.name);
        const claim = claims.at(-1);
        return claim ? [{ claimedAt: Date.parse(claim.at), resolvedAt: resolved ? Date.parse(resolved.at) : null }] : [];
    });
    return [...seeded, ...live];
};

const median = (values: readonly number[]) => {
    if (!values.length) return null;
    const sorted = [...values].sort((first, second) => first - second);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const figures = (work: readonly Work[], from: number, to: number) => {
    const claimed = work.filter(({ claimedAt }) => claimedAt >= from && claimedAt < to);
    const resolved = work.filter(({ resolvedAt }) => resolvedAt !== null && resolvedAt >= from && resolvedAt < to);
    return {
        claimed: claimed.length,
        resolved: resolved.length,
        medianResolve: median(resolved.map(({ claimedAt, resolvedAt }) => ((resolvedAt ?? claimedAt) - claimedAt) / TIME_MS.minute)),
    };
};

const UNITS = { claimed: "count", resolved: "count", medianResolve: "minutes" } as const satisfies Partial<Record<MetricDto["id"], MetricDto["unit"]>>;
const AGENT_IDS = ["claimed", "resolved", "medianResolve"] as const;

const agentMetrics = withCaller(({ path }, _params, caller) => {
    if (!hasAnyRole(caller.user.roles, OPS_ACTOR_ROLES)) return fail(HTTP_STATUS.forbidden, MOCK_OPS_DASHBOARD.messages.forbidden, path);
    const period = AGENT_METRIC_PERIODS.find((known) => known === queryOf(path).period) ?? "shift";
    const now = new Date().getTime();
    const span = SPANS[period];
    const work = workOf(caller.user, now);
    const current = figures(work, now - span, now);
    const before = figures(work, now - 2 * span, now - span);
    const metrics = AGENT_IDS.map((id): MetricDto => ({ id, unit: UNITS[id], value: current[id], previous: before[id], sample: current.claimed, withheld: false }));
    return ok(HTTP_STATUS.ok, { scope: "agent", period, from: new Date(now - span).toISOString(), to: new Date(now).toISOString(), currency: CURRENCY, metrics, checkedAt: new Date(now).toISOString() });
});

export const metricsByScope: MockHandler = (request, params) => {
    const scope = queryOf(request.path).scope;
    const handler = scope === "agent" ? agentMetrics : (FINANCE_METRICS[scope ?? ""] ?? shipperMetrics);
    return handler(request, params);
};

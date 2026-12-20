import { ATTENTION } from "@/lib/attention/constants";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { MOCK_ATTENTION, MOCK_RECOMMENDATIONS } from "@/lib/data/mocks/carrier-dashboard";
import { MOCK_SAVED_MESSAGES } from "@/lib/data/mocks/saved";
import { carrierAttention } from "@/lib/mocks/attention-carrier";
import { financeAttention, opsAttention } from "@/lib/mocks/attention-ops";
import { shipperAttention } from "@/lib/mocks/attention-shipper";
import { carrierMarks, marksOf } from "@/lib/mocks/carrier-marks";
import { fleetCarrier } from "@/lib/mocks/fleet-plan";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { loadWatchRequestSchema, attentionQuerySchema } from "@/lib/validations/attention";
import { queryOf } from "@/lib/validations/freight";
import { FINANCE_ROLES } from "@/lib/finance/constants";
import { OPS_DASHBOARD_ROLES } from "@/lib/ops/constants";
import { SAVED } from "@/lib/saved/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

const iso = (instant: number) => new Date(instant).toISOString();

const byDeadline = (first: AttentionItemDto, second: AttentionItemDto) =>
    (first.deadline ? Date.parse(first.deadline) : Number.POSITIVE_INFINITY) - (second.deadline ? Date.parse(second.deadline) : Number.POSITIVE_INFINITY);

export const attentionList = withCaller(({ path }, _params, caller) => {
    const query = attentionQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { scope, limit = ATTENTION.pageSize } = query.data;
    if (!hasAnyRole(caller.user.roles, scope === "ops" ? OPS_DASHBOARD_ROLES : scope === "finance" ? FINANCE_ROLES : ROLE_GROUPS[scope])) return fail(HTTP_STATUS.forbidden, MOCK_ATTENTION.forbidden, path);
    const now = new Date().getTime();
    const items = { carrier: carrierAttention, shipper: shipperAttention, ops: opsAttention, finance: financeAttention }[scope](caller, now).sort(byDeadline);
    return ok(HTTP_STATUS.ok, { items: items.slice(0, limit), total: items.length, checkedAt: iso(now) });
});

export const dismissRecommendation = withCaller(({ path }, { loadId }, caller) => {
    if (!fleetCarrier(caller) || !freightStore().loads.has(loadId)) return fail(HTTP_STATUS.notFound, MOCK_RECOMMENDATIONS.missing, path);
    marksOf(carrierMarks().dismissed, caller.user.id).add(loadId);
    return ok(HTTP_STATUS.ok, { loadId });
});

export const watchLoad = withCaller(({ path, body }, { loadId }, caller) => {
    const input = loadWatchRequestSchema.safeParse(body);
    if (!input.success || !fleetCarrier(caller)) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const load = freightStore().loads.get(loadId);
    if (!load) return fail(HTTP_STATUS.notFound, MOCK_RECOMMENDATIONS.missing, path);
    const watched = marksOf(carrierMarks().watched, caller.user.id);
    if (input.data.watched && load.status !== "Posted") return fail(HTTP_STATUS.conflict, MOCK_RECOMMENDATIONS.gone, path);
    if (input.data.watched && !watched.has(loadId) && watched.size >= SAVED.watchLimit) {
        return fail(HTTP_STATUS.unprocessable, fillTemplate(MOCK_SAVED_MESSAGES.watchLimit, { limit: String(SAVED.watchLimit) }), path);
    }
    if (input.data.watched) watched.add(loadId);
    else watched.delete(loadId);
    return ok(HTTP_STATUS.ok, { loadId, watched: input.data.watched });
});

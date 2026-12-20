import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { VettingQueueItemDto } from "@/lib/contract/schemas";
import { MOCK_CARRIER_SEEDS } from "@/lib/data/mocks/carrier-onboarding";
import { MOCK_VETTING_TEXT } from "@/lib/data/mocks/vetting-evidence";
import { COMPLIANCE_DASHBOARD, COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { applicationOf } from "@/lib/mocks/carrier-vetting-store";
import { vettingView } from "@/lib/mocks/carrier-vetting-view";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import type { VettingQueueStatus } from "@/lib/types";
import { queueQuerySchema } from "@/lib/validations/compliance";
import { queryOf } from "@/lib/validations/freight";

const OPEN: readonly VettingQueueItemDto["status"][] = ["PendingReview", "InfoRequested"];

export const isReviewer = (caller: MockCaller) => caller.staff && hasAnyRole(caller.user.roles, COMPLIANCE_ROLES);

const slaOf = (dueAt: string | null, now: number): VettingQueueItemDto["sla"] => {
    if (dueAt === null) return "none";
    const left = Date.parse(dueAt) - now;
    if (left < 0) return "breached";
    return left <= COMPLIANCE_DASHBOARD.nearBreachMs ? "nearBreach" : "onTime";
};

const shown = (status: VettingQueueStatus) => (item: VettingQueueItemDto) => (status === "open" ? OPEN.includes(item.status) : item.status === status);
const dueOrder = (item: VettingQueueItemDto) => (item.dueAt ? Date.parse(item.dueAt) : Number.MAX_SAFE_INTEGER);

export const vettingQueue = withCaller(({ path }, _params, caller) => {
    if (!isReviewer(caller)) return fail(HTTP_STATUS.forbidden, MOCK_VETTING_TEXT.forbidden, path);
    const query = queueQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const { status = "open", cursor, limit = COMPLIANCE_DASHBOARD.pageSize } = query.data;
    const now = new Date().getTime();
    const items = Object.keys(MOCK_CARRIER_SEEDS)
        .flatMap((organisation) => {
            const record = applicationOf(organisation);
            if (!record) return [];
            const view = vettingView(record, caller);
            return [
                {
                    carrier: view.carrier,
                    status: view.status,
                    submittedAt: view.submittedAt,
                    dueAt: view.dueAt,
                    sla: slaOf(view.dueAt, now),
                    openSignals: view.signals.filter((signal) => signal.reviewed === null).length,
                    approvalBlock: view.approvalBlock,
                },
            ];
        })
        .filter(shown(status))
        .toSorted((first, second) => dueOrder(first) - dueOrder(second) || first.carrier.name.localeCompare(second.carrier.name));
    const start = cursor ? items.findIndex((item) => item.carrier.id === cursor) + 1 : 0;
    const page = items.slice(start, start + limit);
    return ok(HTTP_STATUS.ok, { items: page, nextCursor: start + limit < items.length ? (page.at(-1)?.carrier.id ?? null) : null, total: items.length, checkedAt: new Date(now).toISOString() });
});

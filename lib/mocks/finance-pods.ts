import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS } from "@/lib/constants";
import type { PodReviewItemDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_FINANCE_MESSAGES as messages } from "@/lib/data/mocks/finance";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { FINANCE, FINANCE_ROLES } from "@/lib/finance/constants";
import { financeStore } from "@/lib/mocks/finance-store";
import { withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { membersOf, notify } from "@/lib/mocks/notify";
import type { MockHandler, MockPodReview } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { decidePodSchema, financePageSchema } from "@/lib/validations/finance";
import { queryOf } from "@/lib/validations/freight";

const DECIDED_WORDS = { verify: "verified", reject: "rejected" } as const;
const iso = (instant: number) => new Date(instant).toISOString();

export const forFinance = (handler: Parameters<typeof withCaller>[0]): MockHandler =>
    withCaller((request, params, caller) => (hasAnyRole(caller.user.roles, FINANCE_ROLES) ? handler(request, params, caller) : fail(HTTP_STATUS.forbidden, messages.forbidden, request.path)));

const toItem = (review: MockPodReview): PodReviewItemDto | null => {
    const load = freightStore().loads.get(review.loadId);
    if (!load) return null;
    const last = load.stops[load.stops.length - 1];
    const facility = MOCK_FACILITIES[last.facility];
    return {
        id: review.id,
        documentId: review.documentId,
        loadId: load.id,
        carrier: { id: load.carrier ?? "", name: load.carrier ? (MOCK_ORGANISATIONS[load.carrier]?.name ?? load.carrier) : "" },
        consignee: facility.name,
        deliveredAt: last.departedAt ?? last.arrivedAt,
        timeZone: facility.timeZone,
        pallets: load.pallets,
        pages: review.pages,
        signed: review.signed,
        checks: [...review.checks],
        submittedAt: iso(review.submittedAt),
        version: review.version,
    };
};

export const podReviews = forFinance(({ path }) => {
    const query = financePageSchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, messages.invalid, path);
    const { cursor, limit = FINANCE.pageSize } = query.data;
    const open = [...financeStore().reviews.values()].filter((review) => review.decided === null).sort((first, second) => first.submittedAt - second.submittedAt);
    const items = open.flatMap((review) => toItem(review) ?? []);
    const start = cursor ? items.findIndex((item) => item.id === cursor) + 1 : 0;
    const page = items.slice(start, start + limit);
    return ok(HTTP_STATUS.ok, { items: page, nextCursor: start + limit < items.length ? (page.at(-1)?.id ?? null) : null, total: items.length, checkedAt: iso(new Date().getTime()) });
});

export const decidePod = forFinance(({ path, body }, { reviewId }, caller) => {
    const review = financeStore().reviews.get(reviewId);
    const load = review ? freightStore().loads.get(review.loadId) : undefined;
    if (!review || !load) return fail(HTTP_STATUS.notFound, messages.missing, path);
    const input = decidePodSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, input.error.issues.some((issue) => issue.path[0] === "reason") ? messages.reason : messages.invalid, path);
    const { decision, version, idempotencyKey } = input.data;
    const answer = () => ok(HTTP_STATUS.ok, { id: review.id, loadId: load.id, decision: review.decided?.decision ?? decision, decidedBy: review.decided?.byName ?? caller.user.name, decidedAt: iso(review.decided?.at ?? new Date().getTime()), loadStatus: load.status });
    if (review.decided?.key === idempotencyKey) return answer();
    if (review.decided) return fail(HTTP_STATUS.conflict, fillTemplate(messages.decided, { name: review.decided.byName, decision: DECIDED_WORDS[review.decided.decision] }), path, undefined, { changedBy: review.decided.byName, changedAt: iso(review.decided.at) });
    if (version !== review.version) return fail(HTTP_STATUS.preconditionFailed, messages.stale, path);
    const now = new Date().getTime();
    review.decided = { decision, byName: caller.user.name, at: now, key: idempotencyKey };
    review.version += 1;
    if (decision === "verify") Object.assign(load, { status: "PodVerified", updatedAt: iso(now) });
    else notify(membersOf(load.carrier, ["carrier.dispatcher", "carrier.admin"]), "podRejected", { loadId: load.id });
    return answer();
});

import { startOfMonth } from "date-fns";
import { HTTP_STATUS } from "@/lib/constants";
import type { SettlementSummaryDto } from "@/lib/contract/schemas";
import { CURRENCY } from "@/lib/loads/constants";
import { withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { ok } from "@/lib/mocks/http";
import type { SettlementView } from "@/lib/mocks/settlement-views";
import { admin, scoped } from "@/lib/mocks/settlements";

const bucket = (views: readonly SettlementView[], visible: boolean) => ({
    loads: views.length,
    amountCents: visible ? views.reduce((sum, view) => sum + (view.row.netCents ?? 0), 0) : null,
});

export const settlementSummary = withCaller(({ path }, _params, caller) =>
    scoped(caller, path, (carrier, views, now) => {
        const visible = admin(caller);
        const scheduled = views.filter((view) => view.row.status === "scheduled");
        const dated = new Map<string, SettlementView[]>();
        scheduled.forEach((view) => dated.set(view.row.expectedDate ?? "", [...(dated.get(view.row.expectedDate ?? "") ?? []), view]));
        const monthStart = startOfMonth(now).getTime();
        const summary: SettlementSummaryDto = {
            currency: CURRENCY,
            amountsVisible: visible,
            upcoming: [...dated.entries()].sort(([first], [second]) => first.localeCompare(second)).map(([date, list]) => ({ date, ...bucket(list, visible) })),
            scheduled: bucket(scheduled, visible),
            quickPay: bucket(views.filter((view) => view.row.quickPay.eligible), visible),
            failed: bucket(views.filter((view) => view.row.status === "failed"), visible),
            paidThisMonth: bucket(views.filter((view) => view.row.status === "paid" && Date.parse(view.row.paidAt ?? "") >= monthStart), visible),
            awaitingPod: [...freightStore().loads.values()].filter((load) => load.carrier === carrier && load.status === "Delivered").length,
            processorDelayedSince: null,
            checkedAt: new Date(now).toISOString(),
        };
        return ok(HTTP_STATUS.ok, summary);
    }),
);

import { can } from "@/lib/auth/capabilities";
import { hasAnyRole } from "@/lib/auth/roles";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { MetricDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_SERVICE } from "@/lib/data/mocks/metrics";
import { METRIC_PERIODS } from "@/lib/dashboard/constants";
import { CURRENCY } from "@/lib/loads/constants";
import { FREIGHT_MESSAGES, sees, withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { moneyOf } from "@/lib/mocks/load-views";
import type { MockLoad, MockStop } from "@/lib/types";
import { milesApart } from "@/lib/utils/geo";
import { queryOf } from "@/lib/validations/freight";

const PERCENT = 100;
const SERVICE_ROLES = ["shipper.admin", "shipper.member", "shipper.approver"] as const;

const hashOf = (id: string) => [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
const late = ({ arrivedAt, windowEnd }: MockStop) => arrivedAt !== null && Date.parse(arrivedAt) > Date.parse(windowEnd);
const pointOf = (facility: string): [number, number] => [MOCK_FACILITIES[facility].longitude, MOCK_FACILITIES[facility].latitude];
const milesOf = ({ stops }: MockLoad) => milesApart(pointOf(stops[0].facility), pointOf(stops[stops.length - 1].facility)) * MOCK_SERVICE.roadFactor;
const deliveredAt = ({ stops }: MockLoad) => {
    const last = stops[stops.length - 1];
    return Date.parse(last.departedAt ?? last.arrivedAt ?? "");
};

const share = (loads: readonly MockLoad[], keep: (load: MockLoad) => boolean) => (loads.length ? (loads.filter(keep).length / loads.length) * PERCENT : null);
const average = (values: readonly number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);

const figures = (loads: readonly MockLoad[]) => {
    const spend = loads.reduce((sum, load) => sum + moneyOf(load.charges, "shipper").totalCents, 0);
    const miles = loads.reduce((sum, load) => sum + milesOf(load), 0);
    return {
        onTimePickup: share(loads, (load) => !late(load.stops[0]) && hashOf(load.id) % MOCK_SERVICE.latePickupEvery !== 0),
        onTimeDelivery: share(loads, (load) => !late(load.stops[load.stops.length - 1]) && hashOf(load.id) % MOCK_SERVICE.lateDeliveryEvery !== 0),
        trackingCompliance: share(loads, (load) => load.track !== null || hashOf(load.id) % MOCK_SERVICE.untrackedEvery !== 0),
        spend: loads.length ? spend : null,
        costPerMile: miles > 0 ? spend / miles : null,
        timeToCoverage: average(loads.map((load) => MOCK_SERVICE.coverageHours[hashOf(load.id) % MOCK_SERVICE.coverageHours.length])),
    };
};

const UNITS: Record<MetricDto["id"], MetricDto["unit"]> = {
    claimed: "count",
    resolved: "count",
    medianResolve: "minutes",
    agingCurrent: "cents",
    aging1to30: "cents",
    aging31to60: "cents",
    aging61to90: "cents",
    aging90plus: "cents",
    quickPayCount: "count",
    quickPayFees: "cents",
    timeToPay: "hours",
    onTimePickup: "percent",
    onTimeDelivery: "percent",
    trackingCompliance: "percent",
    spend: "cents",
    costPerMile: "centsPerMile",
    timeToCoverage: "hours",
};
const MONEY: readonly MetricDto["id"][] = ["spend", "costPerMile"];
const METRIC_IDS = ["onTimePickup", "onTimeDelivery", "trackingCompliance", "spend", "costPerMile", "timeToCoverage"] as const satisfies readonly MetricDto["id"][];

export const shipperMetrics = withCaller(({ path }, _params, caller) => {
    const period = METRIC_PERIODS.find((known) => known === queryOf(path).period) ?? "week";
    if (caller.side !== "shipper") return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
    const now = new Date().getTime();
    const span = MOCK_SERVICE.periodDays[period] * TIME_MS.day;
    const mine = [...freightStore().loads.values()].filter(sees(caller)).filter((load) => !Number.isNaN(deliveredAt(load)));
    const within = (from: number, to: number) => mine.filter((load) => deliveredAt(load) >= from && deliveredAt(load) < to);
    const current = within(now - span, now);
    const values = figures(current);
    const before = figures(within(now - 2 * span, now - span));
    const money = can(caller.user.roles, "viewShipperPrice");
    const service = hasAnyRole(caller.user.roles, SERVICE_ROLES);

    const metrics = METRIC_IDS.map((id): MetricDto => {
        const withheld = MONEY.includes(id) ? !money : !service;
        return { id, unit: UNITS[id], value: withheld ? null : values[id], previous: withheld ? null : before[id], sample: current.length, withheld };
    });
    return ok(HTTP_STATUS.ok, { scope: "shipper", period, from: new Date(now - span).toISOString(), to: new Date(now).toISOString(), currency: CURRENCY, metrics, checkedAt: new Date(now).toISOString() });
});

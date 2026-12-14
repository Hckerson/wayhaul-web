import { HTTP_STATUS } from "@/lib/constants";
import { TRACKED_STATUSES, TRACKING } from "@/lib/loads/constants";
import { minutesSince } from "@/lib/loads/tracking";
import { latestPosition } from "@/lib/mocks/fleet";
import { freightStore } from "@/lib/mocks/freight-store";
import { ok } from "@/lib/mocks/http";
import { forOps } from "@/lib/mocks/ops-dashboard";

const iso = (instant: number) => new Date(instant).toISOString();

export const trackingHealth = forOps(() => {
    const now = new Date().getTime();
    const moving = [...freightStore().loads.values()].filter((load) => TRACKED_STATUSES.includes(load.status));
    const ages = moving.map((load) => {
        const latest = latestPosition(load, now);
        return { load, minutes: Math.round(minutesSince(latest?.recordedAt ?? load.updatedAt, now)) };
    });
    const stale = ages
        .filter(({ minutes }) => minutes >= TRACKING.staleMinutes)
        .map(({ load, minutes }) => ({ loadId: load.id, reference: load.id, minutesSince: minutes, exception: minutes >= TRACKING.exceptionMinutes }))
        .sort((first, second) => second.minutesSince - first.minutesSince);
    const tracking = moving.length - stale.length;
    return ok(HTTP_STATUS.ok, {
        inTransit: moving.length,
        tracking,
        compliance: moving.length ? Math.round((tracking / moving.length) * 100) : null,
        staleMinutes: TRACKING.staleMinutes,
        exceptionMinutes: TRACKING.exceptionMinutes,
        stale,
        checkedAt: iso(now),
    });
});

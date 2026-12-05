import { HTTP_STATUS } from "@/lib/constants";
import { carrierLoads, overlaps, spanOf } from "@/lib/mocks/fleet-entries";
import { fleetCarrier } from "@/lib/mocks/fleet-plan";
import { fleetStore } from "@/lib/mocks/fleet-store";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import type { MockUnavailable } from "@/lib/types";
import { unavailableSchema } from "@/lib/validations/fleet";

const AVAILABILITY_MESSAGES = {
    missing: "Truck not found",
    covers: "That period covers {load}, which is booked on this truck",
} as const;

const iso = (instant: number) => new Date(instant).toISOString();
const toPeriod = ({ id, from, to, reason, note }: MockUnavailable) => ({ id, from: iso(from), to: iso(to), reason, note });

const ownTruck = (caller: MockCaller, truckId: string) => {
    const carrier = fleetCarrier(caller);
    const truck = fleetStore().trucks.get(truckId);
    return truck && !caller.staff && carrier && truck.carrier === carrier ? truck : null;
};

export const setUnavailable = withCaller(({ path, body }, { truckId }, caller) => {
    const truck = ownTruck(caller, truckId);
    if (!truck) return fail(HTTP_STATUS.notFound, AVAILABILITY_MESSAGES.missing, path);
    const input = unavailableSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);

    const { unavailable } = fleetStore();
    const known = unavailable.get(input.data.id);
    if (known) return ok(HTTP_STATUS.ok, toPeriod(known));

    const period = { from: Date.parse(input.data.from), to: Date.parse(input.data.to) };
    const covered = carrierLoads(truck.carrier).find((load) => load.truck === truck.id && overlaps(spanOf(load), period));
    if (covered) return fail(HTTP_STATUS.unprocessable, AVAILABILITY_MESSAGES.covers.replace("{load}", covered.id), path);

    const record = { id: input.data.id, truck: truck.id, ...period, reason: input.data.reason, note: input.data.note ?? null };
    unavailable.set(record.id, record);
    return ok(HTTP_STATUS.created, toPeriod(record));
});

export const endUnavailable = withCaller(({ path }, { truckId, periodId }, caller) => {
    const truck = ownTruck(caller, truckId);
    const period = fleetStore().unavailable.get(periodId);
    if (!truck || !period || period.truck !== truck.id) return fail(HTTP_STATUS.notFound, AVAILABILITY_MESSAGES.missing, path);
    const now = new Date().getTime();
    if (period.from >= Math.min(now, period.to)) {
        fleetStore().unavailable.delete(period.id);
        return ok(HTTP_STATUS.ok, toPeriod({ ...period, to: period.from }));
    }
    period.to = Math.min(period.to, now);
    return ok(HTTP_STATUS.ok, toPeriod(period));
});

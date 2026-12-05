import { can } from "@/lib/auth/capabilities";
import { HTTP_STATUS } from "@/lib/constants";
import type { PostLoadRequestDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_TENDERS } from "@/lib/data/mocks/tenders";
import { fleetCarrier } from "@/lib/mocks/fleet-plan";
import { FREIGHT_MESSAGES, sees, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { holderOf, progressOf, tenderStore } from "@/lib/mocks/tender-engine";
import { samePlace } from "@/lib/tenders/view";
import type { MockLoad } from "@/lib/types";
import { tenderDeclineSchema } from "@/lib/validations/tenders";

const { messages } = MOCK_TENDERS;

const placeOf = (facility: string) => ({ city: MOCK_FACILITIES[facility].city, region: MOCK_FACILITIES[facility].region });

export const startTender = (load: MockLoad, strategy: PostLoadRequestDto["strategy"], now: number) => {
    if (strategy === "openMarket") return;
    const origin = placeOf(load.stops[0].facility);
    const destination = placeOf(load.stops[load.stops.length - 1].facility);
    const rule = [...tenderStore().rules.values()].find((candidate) => candidate.organisation === load.shipper && samePlace(candidate.origin, origin) && samePlace(candidate.destination, destination));
    if (!rule || rule.carriers.length === 0) return;
    tenderStore().tenders.set(load.id, { loadId: load.id, strategy, carriers: [...rule.carriers], windowMinutes: rule.windowMinutes, startedAt: now, declined: new Map(), skippedAt: null, skippedBy: null });
};

export const offersTo = (carrier: string, now: number) =>
    [...tenderStore().tenders.keys()].flatMap((loadId) => {
        const load = freightStore().loads.get(loadId);
        const found = load ? holderOf(load, now) : null;
        const step = found?.progress.steps.find((candidate) => candidate.outcome === "offered");
        return load && found && found.holder === carrier && step?.endsAt ? [{ load, endsAt: step.endsAt }] : [];
    });

const tenderFor = (caller: MockCaller, loadId: string) => {
    const load = freightStore().loads.get(loadId);
    const tender = tenderStore().tenders.get(loadId);
    return load && tender && sees(caller)(load) ? { load, tender } : null;
};

export const tenderProgress = withCaller(({ path }, { loadId }, caller) => {
    const found = tenderFor(caller, loadId);
    return found ? ok(HTTP_STATUS.ok, progressOf(found.tender, found.load, new Date().getTime())) : fail(HTTP_STATUS.notFound, messages.none, path);
});

export const skipTender = withCaller(({ path }, { loadId }, caller) => {
    const found = tenderFor(caller, loadId);
    if (!found) return fail(HTTP_STATUS.notFound, messages.none, path);
    if (!can(caller.user.roles, "postLoads")) return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.invalid, path);
    const now = new Date().getTime();
    const progress = progressOf(found.tender, found.load, now);
    if (progress.state === "accepted") return fail(HTTP_STATUS.conflict, messages.accepted, path);
    if (progress.state === "offering" || progress.state === "unfilled") Object.assign(found.tender, { skippedAt: now, skippedBy: caller.user.name });
    return ok(HTTP_STATUS.ok, progressOf(found.tender, found.load, now));
});

export const declineTender = withCaller(({ path, body }, { loadId }, caller) => {
    const input = tenderDeclineSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const load = freightStore().loads.get(loadId);
    const tender = tenderStore().tenders.get(loadId);
    const carrier = fleetCarrier(caller);
    const now = new Date().getTime();
    const found = load ? holderOf(load, now) : null;
    if (!load || !tender || !carrier || !can(caller.user.roles, "bookLoad") || found?.holder !== carrier) return fail(HTTP_STATUS.conflict, messages.notHolder, path);
    tender.declined.set(carrier, now);
    return ok(HTTP_STATUS.ok, progressOf(tender, load, now));
});

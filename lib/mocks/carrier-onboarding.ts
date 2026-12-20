import { can } from "@/lib/auth/capabilities";
import { hasAnyRole } from "@/lib/auth/roles";
import { subYears } from "date-fns";
import { HTTP_STATUS } from "@/lib/constants";
import { MOCK_REGISTRY, MOCK_REGISTRY_SCENARIOS } from "@/lib/data/mocks/carrier-registry";
import { complianceOf, decide, outstandingOf } from "@/lib/mocks/carrier-compliance";
import { carrierRecordOf, carrierView, markCarrierStep, type CarrierRecord } from "@/lib/mocks/carrier-onboarding-store";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok, UNAVAILABLE } from "@/lib/mocks/http";
import type { AuthorityRecordDto } from "@/lib/contract/schemas";
import type { MockRegistryRecord, MockRequest, MockResponse } from "@/lib/types";
import { authorityQuerySchema, carrierQuerySchema, versionInputSchema } from "@/lib/validations/carrier-onboarding";
import { queryOf } from "@/lib/validations/freight";

export const CARRIER_MESSAGES = {
    forbidden: "Only the carrier's admin can complete onboarding",
    missing: "Onboarding not found",
    stale: "This step changed since you opened it",
    notFound: "No registry record matches these numbers",
    taken: "This authority is registered to another Haulr organisation",
    busy: "Too many lookups",
    outstanding: "Items are still outstanding",
    reviewing: "Already under review",
} as const;

const ADMIN = ["carrier.admin"] as const;

export const ownCarrier = (caller: MockCaller) => (caller.organisation && caller.side === "carrier" ? carrierRecordOf(caller.organisation) : null);

export const readCarrierOnboarding = withCaller(({ path }, _params, caller) => {
    const query = carrierQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    if (caller.staff) {
        const record = query.data.org && can(caller.user.roles, "viewAsOrganisation") ? carrierRecordOf(query.data.org) : null;
        return record ? ok(HTTP_STATUS.ok, carrierView(record, { readOnly: true, viewAs: true })) : fail(HTTP_STATUS.notFound, CARRIER_MESSAGES.missing, path);
    }
    const record = ownCarrier(caller);
    if (!record) return fail(caller.side === "carrier" ? HTTP_STATUS.notFound : HTTP_STATUS.forbidden, CARRIER_MESSAGES.missing, path);
    return ok(HTTP_STATUS.ok, carrierView(record, { readOnly: !hasAnyRole(caller.user.roles, ADMIN) || caller.viewAs?.vas.mode === "read", viewAs: Boolean(caller.viewAs) }));
});

export const registryRecordOf = ({ usdot, mc, legalName, address, status, authorityType, inactiveReason, registeredYearsAgo }: MockRegistryRecord): AuthorityRecordDto => ({
    usdot,
    mc,
    legalName,
    address,
    status,
    authorityType,
    inactiveReason,
    registeredAt: subYears(new Date(), registeredYearsAgo).toISOString(),
});

export const lookupAuthority = withCaller(({ path }, _params, caller) => {
    const query = authorityQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { usdot, mc } = query.data;
    if (usdot === MOCK_REGISTRY_SCENARIOS.down) return fail(HTTP_STATUS.serviceUnavailable, UNAVAILABLE, path);
    if (usdot === MOCK_REGISTRY_SCENARIOS.busy) return fail(HTTP_STATUS.tooManyRequests, CARRIER_MESSAGES.busy, path, { "Retry-After": String(MOCK_REGISTRY_SCENARIOS.retryAfter) });
    const record = Object.hasOwn(MOCK_REGISTRY, usdot) ? MOCK_REGISTRY[usdot] : null;
    const digits = (value: string) => value.replace(/\D/g, "");
    if (!record || digits(record.mc) !== digits(mc)) return fail(HTTP_STATUS.notFound, CARRIER_MESSAGES.notFound, path);
    if (record.owner && record.owner !== caller.organisation) return fail(HTTP_STATUS.conflict, CARRIER_MESSAGES.taken, path);
    return ok(HTTP_STATUS.ok, registryRecordOf(record));
});

type CarrierSave = (record: CarrierRecord, caller: MockCaller, request: MockRequest) => MockResponse | null | Promise<MockResponse | null>;

export const carrierSaving = (step: keyof CarrierRecord["steps"], save: CarrierSave) =>
    withCaller(async (request: MockRequest, _params, caller) => {
        const { path, body } = request;
        const record = ownCarrier(caller);
        if (!record || caller.staff || !hasAnyRole(caller.user.roles, ADMIN)) return fail(HTTP_STATUS.forbidden, CARRIER_MESSAGES.forbidden, path);
        const { rival } = record.seed;
        if (rival && step === "company" && !record.rivalPlayed && record.company === null) {
            record.rivalPlayed = true;
            record.company = rival.company;
            markCarrierStep(record, "company", rival.by);
        }
        const version = typeof body === "object" && body !== null && "version" in body ? body.version : null;
        if (version !== record.version) {
            const mark = record.steps[step];
            return fail(HTTP_STATUS.preconditionFailed, CARRIER_MESSAGES.stale, path, undefined, { changedBy: mark.savedBy, changedAt: mark.savedAt === null ? null : new Date(mark.savedAt).toISOString() });
        }
        const refused = await save(record, caller, request);
        return refused ?? ok(HTTP_STATUS.ok, carrierView(record, { readOnly: false, viewAs: false }));
    });

export const submitCarrier = carrierSaving("review", (record, caller, { body, path }) => {
    if (!versionInputSchema.safeParse(body).success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    if (outstandingOf(record).length) return fail(HTTP_STATUS.unprocessable, CARRIER_MESSAGES.outstanding, path);
    decide(record, new Date().getTime());
    markCarrierStep(record, "review", caller.user.name);
    return null;
});

export const carrierCompliance = withCaller(({ path }, _params, caller) => {
    const query = carrierQuerySchema.safeParse(queryOf(path));
    const organisation = caller.staff && query.success && query.data.org ? query.data.org : caller.organisation;
    const record = organisation ? carrierRecordOf(organisation) : null;
    if (!record) return fail(HTTP_STATUS.notFound, CARRIER_MESSAGES.missing, path);
    return ok(HTTP_STATUS.ok, complianceOf(record));
});

export const resubmitCompliance = withCaller(({ path, body }, _params, caller) => {
    const record = ownCarrier(caller);
    if (!record || !hasAnyRole(caller.user.roles, ADMIN)) return fail(HTTP_STATUS.forbidden, CARRIER_MESSAGES.forbidden, path);
    if (!versionInputSchema.safeParse(body).success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    if (record.status !== "InfoRequested" && record.status !== "Rejected" && record.status !== "Suspended") return fail(HTTP_STATUS.conflict, CARRIER_MESSAGES.reviewing, path);
    if (outstandingOf(record).length) return fail(HTTP_STATUS.unprocessable, CARRIER_MESSAGES.outstanding, path);
    decide(record, new Date().getTime(), record.status === "Suspended");
    record.version += 1;
    return ok(HTTP_STATUS.ok, complianceOf(record));
});

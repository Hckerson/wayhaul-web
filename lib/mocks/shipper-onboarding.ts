import { can } from "@/lib/auth/capabilities";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_CREDIT } from "@/lib/data/mocks/onboarding";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok, UNAVAILABLE } from "@/lib/mocks/http";
import { markStep, onboardingOf, onboardingView, type OnboardingRecord } from "@/lib/mocks/onboarding-store";
import { attachedMethod } from "@/lib/mocks/payment-setup";
import type { MockRequest, MockResponse, OnboardingStepId } from "@/lib/types";
import { billingInputSchema, companyInputSchema, creditInputSchema, onboardingQuerySchema, teamInputSchema } from "@/lib/validations/onboarding";
import { queryOf } from "@/lib/validations/freight";

const MESSAGES = {
    forbidden: "Only the organisation's admin can complete onboarding",
    missing: "Onboarding not found",
    stale: "This step changed since you opened it",
} as const;
const EDITOR = { readOnly: false, viewAs: false } as const;

const ownRecord = (caller: MockCaller) => (caller.organisation && caller.side === "shipper" ? onboardingOf(caller.organisation) : null);

export const readShipperOnboarding = withCaller(({ path }, _params, caller) => {
    const query = onboardingQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    if (caller.staff) {
        const record = query.data.org && can(caller.user.roles, "viewAsOrganisation") ? onboardingOf(query.data.org) : null;
        return record ? ok(HTTP_STATUS.ok, onboardingView(record, { readOnly: true, viewAs: true })) : fail(HTTP_STATUS.notFound, MESSAGES.missing, path);
    }
    const record = ownRecord(caller);
    if (!record) return fail(caller.side === "shipper" ? HTTP_STATUS.notFound : HTTP_STATUS.forbidden, MESSAGES.missing, path);
    return ok(
        HTTP_STATUS.ok,
        onboardingView(record, {
            readOnly: !can(caller.user.roles, "manageOnboarding") || caller.viewAs?.vas.mode === "read",
            viewAs: Boolean(caller.viewAs),
        }),
    );
});

type StepSave = (record: OnboardingRecord, caller: MockCaller, body: unknown, path: string) => MockResponse | null;

const saving = (step: OnboardingStepId, save: StepSave) =>
    withCaller(({ path, body }: MockRequest, _params, caller) => {
        const record = ownRecord(caller);
        if (!record || caller.staff || !can(caller.user.roles, "manageOnboarding")) return fail(HTTP_STATUS.forbidden, MESSAGES.forbidden, path);
        const { rival } = record.seed;
        if (rival && step === "company" && !record.rivalPlayed && record.company === null) {
            record.rivalPlayed = true;
            record.company = rival.company;
            markStep(record, "company", rival.by);
        }
        const version = typeof body === "object" && body !== null && "version" in body ? body.version : null;
        if (version !== record.version) {
            const mark = record.steps[step];
            return fail(HTTP_STATUS.preconditionFailed, MESSAGES.stale, path, undefined, {
                changedBy: mark.savedBy,
                changedAt: mark.savedAt === null ? null : new Date(mark.savedAt).toISOString(),
            });
        }
        return save(record, caller, body, path) ?? ok(HTTP_STATUS.ok, onboardingView(record, EDITOR));
    });

const invalid = (path: string) => fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);

export const saveCompany = saving("company", (record, caller, body, path) => {
    const input = companyInputSchema.safeParse(body);
    if (!input.success) return invalid(path);
    const { taxId, legalName, address, lanes, volumeBand, equipment } = input.data;
    record.company = {
        legalName,
        address,
        lanes,
        volumeBand,
        equipment,
        taxIdLast4: taxId.slice(-4),
    };
    if (record.seed.screening && record.screeningUntil === null) record.screeningUntil = new Date().getTime() + MOCK_CREDIT.screeningHours * TIME_MS.hour;
    markStep(record, "company", caller.user.name);
    return null;
});

export const saveBilling = saving("billing", (record, caller, body, path) => {
    const input = billingInputSchema.safeParse(body);
    if (!input.success) return invalid(path);
    const { contacts, option, methodId } = input.data;
    if (option === "prepay" && !attachedMethod(record.organisation, methodId)) return invalid(path);
    Object.assign(record, {
        contacts,
        option,
        methodId: option === "prepay" ? methodId : record.methodId,
    });
    markStep(record, "billing", caller.user.name);
    return null;
});

export const applyCredit = saving("billing", (record, _caller, body, path) => {
    const input = creditInputSchema.safeParse(body);
    if (!input.success) return invalid(path);
    if (record.seed.outcome === "unavailable") return fail(HTTP_STATUS.serviceUnavailable, UNAVAILABLE, path);
    const now = new Date().getTime();
    record.credit = {
        status: "pending",
        termsDays: null,
        limitCents: null,
        reason: null,
        submittedAt: new Date(now).toISOString(),
        decidedAt: null,
    };
    record.creditDueAt = now + MOCK_CREDIT.decisionMs;
    record.option = "terms";
    record.version += 1;
    return null;
});

export const saveTeam = saving("team", (record, caller, body, path) => {
    const input = teamInputSchema.safeParse(body);
    if (!input.success) return invalid(path);
    markStep(record, "team", caller.user.name, input.data.skipped ? "skipped" : "saved");
    return null;
});

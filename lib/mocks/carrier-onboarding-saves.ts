import { nanoid } from "nanoid";
import { hasAnyRole } from "@/lib/auth/roles";
import { AGREEMENT_VERSION } from "@/lib/carrier-onboarding/constants";
import { HTTP_STATUS } from "@/lib/constants";
import { MOCK_CARRIER_REVIEW } from "@/lib/data/mocks/carrier-onboarding";
import { MOCK_REGISTRY } from "@/lib/data/mocks/carrier-registry";
import { CARRIER_MESSAGES, carrierSaving, ownCarrier } from "@/lib/mocks/carrier-onboarding";
import { outstandingOf } from "@/lib/mocks/carrier-compliance";
import { markCarrierStep } from "@/lib/mocks/carrier-onboarding-store";
import { addCompanyDocument } from "@/lib/mocks/company-document-store";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { methodFromProcessor, paymentSetup } from "@/lib/mocks/payment-setup";
import { signedInRecently, withReason } from "@/lib/mocks/profile-views";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import { agreementSignSchema, authorityInputSchema, carrierCompanyInputSchema, payoutInputSchema, sameSigner, versionInputSchema } from "@/lib/validations/carrier-onboarding";
import { attachMethodSchema, setupSessionInputSchema } from "@/lib/validations/onboarding";

const MESSAGES = {
    inactive: "This authority is not active",
    signer: "The typed name does not match the account",
    agreement: "A newer agreement version is available",
    reauth: "Confirm it's you to add a payout method",
    used: "This setup session was already used",
    payoutLabel: "Payout account",
} as const;

const invalid = (path: string) => fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);

export const saveAuthority = carrierSaving("authority", (record, caller, { body, path }) => {
    const input = authorityInputSchema.safeParse(body);
    if (!input.success) return invalid(path);
    const { usdot, mc, manual, legalName } = input.data;
    const registry = Object.hasOwn(MOCK_REGISTRY, usdot) ? MOCK_REGISTRY[usdot] : null;
    if (registry?.owner && registry.owner !== record.organisation) return fail(HTTP_STATUS.conflict, CARRIER_MESSAGES.taken, path);
    if (!manual && (!registry || registry.status !== "active")) return fail(HTTP_STATUS.unprocessable, MESSAGES.inactive, path);
    record.authority =
        manual || !registry ? { usdot, mc, legalName: legalName ?? "", status: "manual", manualReview: true } : { usdot, mc: registry.mc, legalName: registry.legalName, status: "active", manualReview: false };
    markCarrierStep(record, "authority", caller.user.name);
    return null;
});

export const saveCarrierCompany = carrierSaving("company", (record, caller, { body, path }) => {
    const input = carrierCompanyInputSchema.safeParse(body);
    if (!input.success) return invalid(path);
    const { contacts, fleetSize, equipment, lanes, regions } = input.data;
    record.company = { contacts, fleetSize, equipment, lanes, regions };
    markCarrierStep(record, "company", caller.user.name);
    return null;
});

export const signAgreement = carrierSaving("documents", (record, caller, { body, path }) => {
    const input = agreementSignSchema.safeParse(body);
    if (!input.success) return invalid(path);
    if (input.data.agreementVersion !== AGREEMENT_VERSION) return fail(HTTP_STATUS.preconditionFailed, MESSAGES.agreement, path);
    if (!sameSigner(input.data.signerName, caller.user.name)) return fail(HTTP_STATUS.unprocessable, MESSAGES.signer, path);
    const signedAt = new Date().getTime();
    record.agreement = { version: AGREEMENT_VERSION, signerName: caller.user.name, signedAt, ip: MOCK_CARRIER_REVIEW.signerIp };
    addCompanyDocument(
        record.organisation,
        { type: "carrierAgreement", fileName: `haulr-carrier-agreement-v${AGREEMENT_VERSION}.pdf`, contentType: "application/pdf", sizeBytes: MOCK_CARRIER_REVIEW.agreementBytes, uploadedByName: caller.user.name },
        signedAt,
    );
    record.version += 1;
    return null;
});

export const saveDocuments = carrierSaving("documents", (record, caller, { body, path }) => {
    if (!versionInputSchema.safeParse(body).success) return invalid(path);
    if (outstandingOf(record).some(({ step }) => step === "documents")) return fail(HTTP_STATUS.unprocessable, CARRIER_MESSAGES.outstanding, path);
    markCarrierStep(record, "documents", caller.user.name);
    return null;
});

export const savePayout = carrierSaving("payout", (record, caller, { body, path }) => {
    const input = payoutInputSchema.safeParse(body);
    if (!input.success || paymentSetup().methods.get(input.data.methodId)?.organisation !== record.organisation) return invalid(path);
    record.payoutId = input.data.methodId;
    markCarrierStep(record, "payout", caller.user.name);
    return null;
});

export const createPayoutSession = withCaller(async ({ path, body, token }, _params, caller) => {
    const record = ownCarrier(caller);
    if (!record || caller.staff || !hasAnyRole(caller.user.roles, ["carrier.admin"])) return fail(HTTP_STATUS.forbidden, CARRIER_MESSAGES.forbidden, path);
    if (!(await signedInRecently(token))) return withReason(fail(HTTP_STATUS.forbidden, MESSAGES.reauth, path), REAUTH_REQUIRED);
    const input = setupSessionInputSchema.safeParse(body);
    if (!input.success) return invalid(path);
    const id = `seti_${nanoid()}`;
    paymentSetup().sessions.set(id, { organisation: record.organisation, used: false });
    return ok(HTTP_STATUS.created, { id, clientSecret: `${id}_secret_${nanoid()}`, processor: "triumph", methodTypes: ["ach"] });
});

export const attachPayout = withCaller(({ path, body }, _params, caller) => {
    const record = ownCarrier(caller);
    if (!record || caller.staff) return fail(HTTP_STATUS.forbidden, CARRIER_MESSAGES.forbidden, path);
    const input = attachMethodSchema.safeParse(body);
    if (!input.success) return invalid(path);
    const { sessions, methods } = paymentSetup();
    const session = sessions.get(input.data.setupId);
    const method = methodFromProcessor(record.organisation, input.data.processorMethodId);
    if (!session || session.organisation !== record.organisation || session.used || !method || method.type !== "ach") return fail(HTTP_STATUS.conflict, MESSAGES.used, path);
    session.used = true;
    const payout = { ...method, label: MESSAGES.payoutLabel, status: "verified" as const };
    methods.set(payout.id, payout);
    const { id, type, label, last4, brand, status, isDefault } = payout;
    return ok(HTTP_STATUS.created, { id, type, label, last4, brand, status, isDefault });
});

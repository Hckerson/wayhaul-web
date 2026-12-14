import { nanoid } from "nanoid";
import { can } from "@/lib/auth/capabilities";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_CREDIT } from "@/lib/data/mocks/onboarding";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { methodFromProcessor, paymentSetup } from "@/lib/mocks/payment-setup";
import { mockStore } from "@/lib/mocks/store";
import { INVITATION_DAYS } from "@/lib/team/constants";
import { attachMethodSchema, inviteMemberSchema, setupSessionInputSchema } from "@/lib/validations/onboarding";

const MESSAGES = {
    forbidden: "Only the organisation's admin can do this",
    taken: "{email} is already a member here or in another organisation",
    limit: "Too many invitations; try again later",
    used: "This setup session was already used",
} as const;

const adminOrg = (caller: MockCaller) => (!caller.staff && caller.side === "shipper" && can(caller.user.roles, "manageOnboarding") ? caller.organisation : null);

export const inviteMember = withCaller(({ path, body }, _params, caller) => {
    const organisation = adminOrg(caller);
    if (!organisation) return fail(HTTP_STATUS.forbidden, MESSAGES.forbidden, path);
    const input = inviteMemberSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);

    const email = input.data.email.toLowerCase();
    const { memberships, invitations } = mockStore();
    const now = new Date().getTime();
    const recent = [...invitations.values()].filter((invitation) => invitation.organisation === organisation && invitation.sentAt && now - Date.parse(invitation.sentAt) < TIME_MS.hour);
    if (recent.length >= MOCK_CREDIT.invitesPerHour)
        return fail(HTTP_STATUS.tooManyRequests, MESSAGES.limit, path, {
            "Retry-After": String(TIME_MS.hour / TIME_MS.second),
        });
    const invited = [...invitations.values()].some((invitation) => invitation.email === email && invitation.status === "open");
    if (memberships.has(email) || invited) return fail(HTTP_STATUS.conflict, MESSAGES.taken.replace("{email}", email), path);

    invitations.set(`inv_${nanoid()}`, {
        email,
        organisation,
        inviter: caller.user.name,
        role: input.data.role,
        status: "open",
        sentAt: new Date(now).toISOString(),
    });
    return ok(HTTP_STATUS.created, {
        email,
        role: input.data.role,
        expiresAt: new Date(now + INVITATION_DAYS * TIME_MS.day).toISOString(),
    });
});

export const createSetupSession = withCaller(({ path, body }, _params, caller) => {
    const organisation = adminOrg(caller);
    if (!organisation) return fail(HTTP_STATUS.forbidden, MESSAGES.forbidden, path);
    const input = setupSessionInputSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const id = `seti_${nanoid()}`;
    paymentSetup().sessions.set(id, { organisation, used: false });
    return ok(HTTP_STATUS.created, {
        id,
        clientSecret: `${id}_secret_${nanoid()}`,
        processor: "stripe",
        methodTypes: input.data.methodTypes,
    });
});

export const attachPaymentMethod = withCaller(({ path, body }, _params, caller) => {
    const organisation = adminOrg(caller);
    if (!organisation) return fail(HTTP_STATUS.forbidden, MESSAGES.forbidden, path);
    const input = attachMethodSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, FREIGHT_MESSAGES.invalid, path);
    const { sessions, methods } = paymentSetup();
    const session = sessions.get(input.data.setupId);
    const method = methodFromProcessor(organisation, input.data.processorMethodId);
    if (!session || session.organisation !== organisation || session.used || !method) return fail(HTTP_STATUS.conflict, MESSAGES.used, path);
    session.used = true;
    methods.set(method.id, method);
    const { id, type, label, last4, brand, status, isDefault } = method;
    return ok(HTTP_STATUS.created, {
        id,
        type,
        label,
        last4,
        brand,
        status,
        isDefault,
    });
});

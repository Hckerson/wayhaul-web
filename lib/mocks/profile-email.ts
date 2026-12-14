import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_MFA } from "@/lib/data/mocks/mfa";
import { MOCK_PROFILE_MESSAGES as messages } from "@/lib/data/mocks/profiles";
import { withCaller } from "@/lib/mocks/freight-access";
import { fail, issueSession, ok } from "@/lib/mocks/http";
import { profileByToken, profileOf } from "@/lib/mocks/profile-store";
import { managedRefusal, signedInRecently, toProfile, touch, withReason } from "@/lib/mocks/profile-views";
import { nowSeconds } from "@/lib/mocks/session-token";
import { mockStore } from "@/lib/mocks/store";
import { PROFILE, REAUTH_REQUIRED } from "@/lib/profile/constants";
import { changeEmailSchema, reauthenticateSchema } from "@/lib/validations/profile";

const RETRY_AFTER = "Retry-After";
const CODE_REQUIRED = "codeRequired";
const inSeconds = (until: number) => String(Math.max(1, Math.ceil((until - new Date().getTime()) / TIME_MS.second)));

const inUse = (email: string) => mockStore().users.has(email) || [...mockStore().users.values()].some((user) => profileOf(user.id).pendingEmail?.address === email);

export const changeEmail = withCaller(async ({ path, body, token }, _params, caller) => {
    const refused = managedRefusal(caller, path);
    if (refused) return refused;
    const input = changeEmailSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const { newEmail } = input.data;
    if (newEmail === caller.user.email.toLowerCase()) return fail(HTTP_STATUS.unprocessable, messages.same, path);
    if (!(await signedInRecently(token))) return withReason(fail(HTTP_STATUS.forbidden, messages.reauth, path), REAUTH_REQUIRED);
    if (inUse(newEmail)) return fail(HTTP_STATUS.conflict, messages.taken, path);
    const profile = profileOf(caller.user.id);
    const now = new Date().getTime();
    profile.pendingEmail = { address: newEmail, token: `eml_${nanoid()}`, requestedAt: new Date(now).toISOString(), resendAvailableAt: new Date(now + PROFILE.resendWaitMs).toISOString() };
    touch(profile, caller);
    return ok(HTTP_STATUS.ok, toProfile(caller, profile));
});

export const resendEmail = withCaller(({ path }, _params, caller) => {
    const profile = profileOf(caller.user.id);
    const pending = profile.pendingEmail;
    if (!pending) return fail(HTTP_STATUS.notFound, messages.noPending, path);
    const until = Date.parse(pending.resendAvailableAt);
    if (until > new Date().getTime()) return fail(HTTP_STATUS.tooManyRequests, messages.resendWait, path, { [RETRY_AFTER]: inSeconds(until) });
    pending.resendAvailableAt = new Date(new Date().getTime() + PROFILE.resendWaitMs).toISOString();
    return ok(HTTP_STATUS.ok, toProfile(caller, profile));
});

export const cancelEmail = withCaller(({ path }, _params, caller) => {
    const profile = profileOf(caller.user.id);
    if (!profile.pendingEmail) return fail(HTTP_STATUS.notFound, messages.noPending, path);
    profile.pendingEmail = null;
    touch(profile, caller);
    return ok(HTTP_STATUS.ok, toProfile(caller, profile));
});

export const reauthenticate = withCaller(async ({ path, body }, _params, caller) => {
    const input = reauthenticateSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const profile = profileOf(caller.user.id);
    const now = new Date().getTime();
    if (profile.reauthLockedUntil && profile.reauthLockedUntil > now) return fail(HTTP_STATUS.tooManyRequests, messages.locked, path, { [RETRY_AFTER]: inSeconds(profile.reauthLockedUntil) });
    const { password, method = "totp", code } = input.data;
    if (password === caller.user.password && caller.user.mfa && !code) return withReason(fail(HTTP_STATUS.unprocessable, messages.codeRequired, path), CODE_REQUIRED);
    const codeOk = !caller.user.mfa || (method === "totp" ? code === MOCK_MFA.code : MOCK_MFA.backupCodes.some((backup) => backup === code?.toUpperCase()));
    if (password !== caller.user.password || !codeOk) {
        profile.reauthAttempts += 1;
        const remaining = PROFILE.reauthAttempts - profile.reauthAttempts;
        if (remaining <= 0) {
            profile.reauthAttempts = 0;
            profile.reauthLockedUntil = now + PROFILE.reauthLockSeconds * TIME_MS.second;
            return fail(HTTP_STATUS.tooManyRequests, messages.locked, path, { [RETRY_AFTER]: String(PROFILE.reauthLockSeconds) });
        }
        return fail(HTTP_STATUS.unprocessable, password === caller.user.password ? messages.code : messages.password, path, undefined, { attemptsRemaining: remaining });
    }
    profile.reauthAttempts = 0;
    profile.reauthLockedUntil = null;
    return issueSession(HTTP_STATUS.ok, caller.user, nowSeconds());
});

export const confirmEmailChange = (token: string) => {
    const profile = profileByToken(token);
    const store = mockStore();
    const user = profile ? [...store.users.values()].find((candidate) => candidate.id === profile.userId) : undefined;
    const pending = profile?.pendingEmail;
    if (!profile || !user || !pending) return null;
    const previous = user.email.toLowerCase();
    const organisation = store.memberships.get(previous);
    store.users.delete(previous);
    user.email = pending.address;
    store.users.set(pending.address, user);
    store.verifiedEmails.add(pending.address);
    if (organisation) {
        store.memberships.delete(previous);
        store.memberships.set(pending.address, organisation);
    }
    profile.pendingEmail = null;
    Object.assign(profile, { version: profile.version + 1, updatedAt: new Date().toISOString(), updatedBy: user.name });
    return pending.address;
};

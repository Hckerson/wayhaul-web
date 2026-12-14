import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_MFA } from "@/lib/data/mocks/mfa";
import { MOCK_SETTINGS_MESSAGES as messages } from "@/lib/data/mocks/settings";
import { MOCK_BREACHED_PASSWORDS } from "@/lib/data/mocks/users";
import { withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { notify } from "@/lib/mocks/notify";
import { settingsOf } from "@/lib/mocks/settings-store";
import { mfaRequired, newBackupCodes, newSecret, reauthRefusal, ssoRefusal, toSecurity } from "@/lib/mocks/settings-views";
import { SETTINGS } from "@/lib/settings/constants";
import { changePasswordSchema, confirmMfaSchema } from "@/lib/validations/settings";

const RETRY_AFTER = "Retry-After";

const alert = (caller: MockCaller) => notify([caller.user.id], "securityChanged", {});

export const viewSecurity = withCaller((_request, _params, caller) => ok(HTTP_STATUS.ok, toSecurity(caller)));

export const changePassword = withCaller(({ path, body }, _params, caller) => {
    const refused = ssoRefusal(caller, path);
    if (refused) return refused;
    const input = changePasswordSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const settings = settingsOf(caller.user);
    const now = new Date().getTime();
    if (settings.passwordLockedUntil && settings.passwordLockedUntil > now) return fail(HTTP_STATUS.tooManyRequests, messages.locked, path, { [RETRY_AFTER]: String(Math.ceil((settings.passwordLockedUntil - now) / TIME_MS.second)) });
    const { currentPassword, newPassword } = input.data;
    if (currentPassword !== caller.user.password) {
        settings.passwordAttempts += 1;
        const remaining = SETTINGS.passwordAttempts - settings.passwordAttempts;
        if (remaining > 0) return fail(HTTP_STATUS.unprocessable, messages.wrongPassword, path, undefined, { attemptsRemaining: remaining });
        settings.passwordAttempts = 0;
        settings.passwordLockedUntil = now + SETTINGS.passwordLockSeconds * TIME_MS.second;
        return fail(HTTP_STATUS.tooManyRequests, messages.locked, path, { [RETRY_AFTER]: String(SETTINGS.passwordLockSeconds) });
    }
    if (newPassword === currentPassword) return fail(HTTP_STATUS.unprocessable, messages.samePassword, path);
    if (MOCK_BREACHED_PASSWORDS.includes(newPassword.toLowerCase())) return fail(HTTP_STATUS.unprocessable, messages.breached, path);
    caller.user.password = newPassword;
    Object.assign(settings, { passwordChangedAt: new Date(now).toISOString(), sessions: [], passwordAttempts: 0, passwordLockedUntil: null });
    alert(caller);
    return ok(HTTP_STATUS.ok, toSecurity(caller));
});

export const startMfa = withCaller(async ({ path, token }, _params, caller) => {
    const refused = ssoRefusal(caller, path) ?? (await reauthRefusal(token, path));
    if (refused) return refused;
    if (caller.user.mfa) return fail(HTTP_STATUS.conflict, messages.enrolled, path);
    const enrolment = { id: `mfe_${nanoid()}`, secret: newSecret(), expiresAt: new Date().getTime() + SETTINGS.enrolmentMs };
    settingsOf(caller.user).enrolment = enrolment;
    const label = encodeURIComponent(`${SETTINGS.issuer}:${caller.user.email}`);
    return ok(HTTP_STATUS.ok, {
        enrolmentId: enrolment.id,
        secret: enrolment.secret,
        otpauthUrl: `otpauth://totp/${label}?secret=${enrolment.secret}&issuer=${SETTINGS.issuer}`,
        expiresAt: new Date(enrolment.expiresAt).toISOString(),
    });
});

export const confirmMfa = withCaller(({ path, body }, _params, caller) => {
    const input = confirmMfaSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.wrongCode, path);
    const settings = settingsOf(caller.user);
    const enrolment = settings.enrolment;
    if (!enrolment || enrolment.id !== input.data.enrolmentId || enrolment.expiresAt < new Date().getTime()) return fail(HTTP_STATUS.notFound, messages.enrolmentMissing, path);
    if (input.data.code !== MOCK_MFA.code) return fail(HTTP_STATUS.unprocessable, messages.wrongCode, path);
    caller.user.mfa = true;
    Object.assign(settings, { enrolment: null, mfaEnrolledAt: new Date().toISOString(), backupCodes: newBackupCodes() });
    alert(caller);
    return ok(HTTP_STATUS.ok, { codes: settings.backupCodes, security: toSecurity(caller) });
});

export const regenerateBackupCodes = withCaller(async ({ path, token }, _params, caller) => {
    const refused = ssoRefusal(caller, path) ?? (await reauthRefusal(token, path));
    if (refused) return refused;
    if (!caller.user.mfa) return fail(HTTP_STATUS.conflict, messages.notEnrolled, path);
    const settings = settingsOf(caller.user);
    settings.backupCodes = newBackupCodes();
    alert(caller);
    return ok(HTTP_STATUS.ok, { codes: settings.backupCodes, security: toSecurity(caller) });
});

export const removeMfa = withCaller(async ({ path, token }, _params, caller) => {
    const refused = ssoRefusal(caller, path) ?? (mfaRequired(caller) ? fail(HTTP_STATUS.forbidden, messages.required, path) : null) ?? (await reauthRefusal(token, path));
    if (refused) return refused;
    if (!caller.user.mfa) return fail(HTTP_STATUS.conflict, messages.notEnrolled, path);
    caller.user.mfa = false;
    Object.assign(settingsOf(caller.user), { mfaEnrolledAt: null, backupCodes: [] });
    alert(caller);
    return ok(HTTP_STATUS.ok, toSecurity(caller));
});

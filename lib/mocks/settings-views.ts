import { customAlphabet } from "nanoid";
import { decodeJwt } from "jose";
import type { NotificationPreferencesDto, SecurityDto, SessionDto } from "@/lib/contract/schemas";
import { HTTP_STATUS, MFA_BACKUP_CODE_LENGTH, TIME_MS } from "@/lib/constants";
import { MOCK_CURRENT_SESSION, MOCK_SETTINGS_MESSAGES as messages } from "@/lib/data/mocks/settings";
import { hasAnyRole } from "@/lib/auth/roles";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { fail } from "@/lib/mocks/http";
import { profileOf } from "@/lib/mocks/profile-store";
import { managedBy, signedInRecently, withReason } from "@/lib/mocks/profile-views";
import { settingsOf } from "@/lib/mocks/settings-store";
import { NOTIFICATION_EVENTS } from "@/lib/notifications/constants";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import { CRITICAL_EVENTS, MFA_REQUIRED_ROLES, SETTINGS } from "@/lib/settings/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const BACKUP = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const newSecret = customAlphabet(BASE32, SETTINGS.secretLength);

const backupCode = customAlphabet(BACKUP, MFA_BACKUP_CODE_LENGTH);

export const newBackupCodes = () => Array.from({ length: SETTINGS.backupCodeCount }, () => backupCode());

export const mfaRequired = (caller: MockCaller) => hasAnyRole(caller.user.roles, MFA_REQUIRED_ROLES);

export const toSecurity = (caller: MockCaller): SecurityDto => {
    const settings = settingsOf(caller.user);
    return {
        mfa: { enabled: caller.user.mfa, required: mfaRequired(caller), enrolledAt: caller.user.mfa ? settings.mfaEnrolledAt : null, backupCodesRemaining: caller.user.mfa ? settings.backupCodes.length : 0 },
        passwordChangedAt: settings.passwordChangedAt,
        managedBy: managedBy(caller),
        breakGlass: false,
    };
};

export const ssoRefusal = (caller: MockCaller, path: string) => {
    const provider = managedBy(caller);
    return provider ? fail(HTTP_STATUS.forbidden, fillTemplate(messages.managed, { provider }), path) : null;
};

export const reauthRefusal = async (token: string | undefined, path: string) => ((await signedInRecently(token)) ? null : withReason(fail(HTTP_STATUS.forbidden, messages.reauth, path), REAUTH_REQUIRED));

const issuedAt = (token: string | undefined) => {
    const claims = token ? decodeJwt(token) : null;
    const authTime = typeof claims?.authTime === "number" ? claims.authTime : claims?.iat;
    return authTime ?? Math.floor(new Date().getTime() / TIME_MS.second);
};

export const currentSessionId = (token: string | undefined) => `ses_current_${issuedAt(token)}`;

export const toSessions = (caller: MockCaller, token: string | undefined): SessionDto[] => {
    const current: SessionDto = {
        id: currentSessionId(token),
        ...MOCK_CURRENT_SESSION,
        signedInAt: new Date(issuedAt(token) * TIME_MS.second).toISOString(),
        lastActiveAt: new Date().toISOString(),
        current: true,
    };
    const others = [...settingsOf(caller.user).sessions].sort((first, second) => Date.parse(second.lastActiveAt) - Date.parse(first.lastActiveAt));
    return [current, ...others.map((session) => ({ ...session, current: false }))];
};

export const toPreferences = (caller: MockCaller): NotificationPreferencesDto => {
    const settings = settingsOf(caller.user);
    return {
        events: NOTIFICATION_EVENTS.map((event) => ({ event, channels: settings.preferences.get(event) ?? { inApp: true, email: false, sms: false }, locked: CRITICAL_EVENTS.includes(event) })),
        quietHours: settings.quietHours,
        smsAvailable: Boolean(profileOf(caller.user.id).phoneNumber),
        updatedAt: settings.updatedAt,
    };
};

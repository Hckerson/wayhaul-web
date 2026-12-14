import { HTTP_STATUS } from "@/lib/constants";
import { MOCK_SETTINGS_MESSAGES as messages } from "@/lib/data/mocks/settings";
import { withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { notify } from "@/lib/mocks/notify";
import { settingsOf } from "@/lib/mocks/settings-store";
import { currentSessionId, reauthRefusal, toPreferences, toSessions } from "@/lib/mocks/settings-views";
import { CRITICAL_EVENTS } from "@/lib/settings/constants";
import { quietHoursSchema, updatePreferenceSchema } from "@/lib/validations/settings";

export const listSessions = withCaller(({ token }, _params, caller) => ok(HTTP_STATUS.ok, toSessions(caller, token)));

export const revokeSession = withCaller(({ path, token }, { sessionId }, caller) => {
    if (sessionId === currentSessionId(token)) return fail(HTTP_STATUS.unprocessable, messages.sessionCurrent, path);
    const settings = settingsOf(caller.user);
    if (!settings.sessions.some((session) => session.id === sessionId)) return fail(HTTP_STATUS.notFound, messages.sessionGone, path);
    settings.sessions = settings.sessions.filter((session) => session.id !== sessionId);
    return ok(HTTP_STATUS.ok, toSessions(caller, token));
});

export const revokeOtherSessions = withCaller(async ({ path, token }, _params, caller) => {
    const refused = await reauthRefusal(token, path);
    if (refused) return refused;
    settingsOf(caller.user).sessions = [];
    notify([caller.user.id], "securityChanged", {});
    return ok(HTTP_STATUS.ok, toSessions(caller, token));
});

export const viewPreferences = withCaller((_request, _params, caller) => ok(HTTP_STATUS.ok, toPreferences(caller)));

export const updatePreference = withCaller(({ path, body }, _params, caller) => {
    const input = updatePreferenceSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const { event, channel, enabled } = input.data;
    const current = toPreferences(caller);
    if (!enabled && channel === "inApp" && CRITICAL_EVENTS.includes(event)) return fail(HTTP_STATUS.forbidden, messages.lockedEvent, path);
    if (enabled && channel === "sms" && !current.smsAvailable) return fail(HTTP_STATUS.unprocessable, messages.noPhone, path);
    const settings = settingsOf(caller.user);
    const channels = settings.preferences.get(event) ?? { inApp: true, email: false, sms: false };
    settings.preferences.set(event, { ...channels, [channel]: enabled });
    settings.updatedAt = new Date().toISOString();
    return ok(HTTP_STATUS.ok, toPreferences(caller));
});

export const updateQuietHours = withCaller(({ path, body }, _params, caller) => {
    const input = quietHoursSchema.safeParse(body);
    if (!input.success) {
        const issue = input.error.issues[0]?.message;
        return fail(HTTP_STATUS.unprocessable, issue === "same" ? messages.quietSame : issue === "zone" ? messages.timeZone : messages.invalid, path);
    }
    const settings = settingsOf(caller.user);
    settings.quietHours = input.data;
    settings.updatedAt = new Date().toISOString();
    return ok(HTTP_STATUS.ok, toPreferences(caller));
});

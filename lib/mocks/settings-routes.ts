import { routes } from "@/lib/contract/routes";
import { changePassword, confirmMfa, regenerateBackupCodes, removeMfa, startMfa, viewSecurity } from "@/lib/mocks/settings";
import { listSessions, revokeOtherSessions, revokeSession, updatePreference, updateQuietHours, viewPreferences } from "@/lib/mocks/settings-sessions";
import type { MockHandler } from "@/lib/types";

export const SETTINGS_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.settingsSecurity()}`]: viewSecurity,
    [`POST ${routes.settingsChangePassword()}`]: changePassword,
    [`POST ${routes.settingsStartMfa()}`]: startMfa,
    [`POST ${routes.settingsConfirmMfa()}`]: confirmMfa,
    [`POST ${routes.settingsRegenerateBackupCodes()}`]: regenerateBackupCodes,
    [`POST ${routes.settingsRemoveMfa()}`]: removeMfa,
    [`GET ${routes.settingsSessions()}`]: listSessions,
    [`POST ${routes.settingsRevokeOtherSessions()}`]: revokeOtherSessions,
    [`POST ${routes.settingsRevokeSession(":sessionId")}`]: revokeSession,
    [`GET ${routes.settingsNotificationPreferences()}`]: viewPreferences,
    [`PATCH ${routes.settingsUpdateNotificationPreference()}`]: updatePreference,
    [`PUT ${routes.settingsUpdateQuietHours()}`]: updateQuietHours,
};

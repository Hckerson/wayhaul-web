import { nanoid } from "nanoid";
import { TIME_MS } from "@/lib/constants";
import type { NotificationChannelsDto } from "@/lib/contract/schemas";
import { MOCK_MFA } from "@/lib/data/mocks/mfa";
import { MOCK_MFA_ENROLLED_DAYS, MOCK_PASSWORD_AGE_DAYS, MOCK_SESSION_SEEDS } from "@/lib/data/mocks/settings";
import { NOTIFICATION_EVENTS, NOTIFICATION_GROUPS } from "@/lib/notifications/constants";
import { CRITICAL_EVENTS, QUIET_HOURS_DEFAULT } from "@/lib/settings/constants";
import type { MockSettings, MockUser, NotificationEvent } from "@/lib/types";

const holder = globalThis as typeof globalThis & { haulrSettings?: Map<string, MockSettings> };

const EMAILED: readonly NotificationEvent[] = [...NOTIFICATION_GROUPS.approvals, ...NOTIFICATION_GROUPS.billing, ...NOTIFICATION_GROUPS.changes, ...CRITICAL_EVENTS];

const ago = (now: number, minutes: number) => new Date(now - minutes * TIME_MS.minute).toISOString();

const DAY_MINUTES = TIME_MS.day / TIME_MS.minute;

const seeded = (user: MockUser, now: number): MockSettings => ({
    passwordChangedAt: ago(now, MOCK_PASSWORD_AGE_DAYS * DAY_MINUTES),
    mfaEnrolledAt: user.mfa ? ago(now, MOCK_MFA_ENROLLED_DAYS * DAY_MINUTES) : null,
    backupCodes: user.mfa ? [...MOCK_MFA.backupCodes] : [],
    enrolment: null,
    sessions: MOCK_SESSION_SEEDS.map((seed) => ({
        id: `ses_${nanoid(10)}`,
        device: seed.device,
        browser: seed.browser,
        kind: seed.kind,
        city: seed.city,
        signedInAt: ago(now, seed.signedInMinutesAgo),
        lastActiveAt: ago(now, seed.activeMinutesAgo),
    })),
    preferences: new Map<NotificationEvent, NotificationChannelsDto>(NOTIFICATION_EVENTS.map((event) => [event, { inApp: true, email: EMAILED.includes(event), sms: false }])),
    quietHours: { ...QUIET_HOURS_DEFAULT, timeZone: "America/Chicago" },
    updatedAt: ago(now, MOCK_PASSWORD_AGE_DAYS * DAY_MINUTES),
    passwordAttempts: 0,
    passwordLockedUntil: null,
});

export const settingsOf = (user: MockUser): MockSettings => {
    const store = (holder.haulrSettings ??= new Map());
    const existing = store.get(user.id);
    if (existing) return existing;
    const created = seeded(user, new Date().getTime());
    store.set(user.id, created);
    return created;
};

export const inAppOn = (user: MockUser, event: NotificationEvent) => settingsOf(user).preferences.get(event)?.inApp !== false;

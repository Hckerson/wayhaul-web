import type { MockSessionSeed } from "@/lib/types";

const HOUR = 60;
const DAY = 24 * HOUR;

export const MOCK_SESSION_SEEDS: readonly MockSessionSeed[] = [
    { device: "iPhone 15", browser: "Safari", kind: "phone", city: "Chicago, IL", signedInMinutesAgo: 2 * DAY, activeMinutesAgo: 35 },
    { device: "Windows PC", browser: "Edge", kind: "desktop", city: "Indianapolis, IN", signedInMinutesAgo: 9 * DAY, activeMinutesAgo: 3 * DAY },
    { device: "iPad", browser: "Safari", kind: "tablet", city: null, signedInMinutesAgo: 20 * DAY, activeMinutesAgo: 12 * DAY },
];

export const MOCK_CURRENT_SESSION = { device: "This browser", browser: "Web", kind: "desktop", city: "Chicago, IL" } as const;

export const MOCK_PASSWORD_AGE_DAYS = 94;

export const MOCK_MFA_ENROLLED_DAYS = 41;

export const MOCK_SETTINGS_MESSAGES = {
    invalid: "Validation failed",
    reauth: "Confirm it's you to make this change",
    managed: "Sign-in security is managed by {provider}",
    wrongPassword: "Your current password isn't right",
    samePassword: "Choose a password you haven't used here",
    breached: "Password found in a data breach",
    locked: "Too many attempts",
    enrolled: "Two-step verification is already on",
    notEnrolled: "Two-step verification is off",
    enrolmentMissing: "That setup expired. Start again",
    wrongCode: "That code isn't right",
    required: "Your role requires two-step verification",
    sessionGone: "That session already ended",
    sessionCurrent: "Sign out of this browser from the account menu",
    lockedEvent: "This alert keeps in-app delivery on because it affects your account or freight",
    noPhone: "Add a phone number in your profile to get texts",
    quietSame: "Quiet hours need different start and end times",
    timeZone: "Unknown time zone",
} as const;

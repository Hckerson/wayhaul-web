import { TIME_MS } from "@/lib/constants";

export const PROFILE = {
    nameMin: 2,
    nameMax: 80,
    phoneMax: 20,
    reauthWindowMs: 10 * TIME_MS.minute,
    resendWaitMs: 60 * TIME_MS.second,
    reauthAttempts: 5,
    reauthLockSeconds: 300,
    avatarMaxBytes: 2 * 1024 * 1024,
    avatarTypes: ["image/jpeg", "image/png"],
    avatarHost: "/api/mock-storage/avatars",
    timeFormat: "MMM d, h:mm a",
} as const;

export const REAUTH_REQUIRED = "reauthRequired";

export const PHONE_PATTERN = /^\+?[\d\s().-]{7,20}$/;

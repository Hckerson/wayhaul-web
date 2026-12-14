import { ROLE_GROUPS } from "@/lib/auth/roles";
import { TIME_MS } from "@/lib/constants";
import { updateNotificationPreferenceDtoSchema } from "@/lib/contract/schemas";
import type { NotificationEvent, RoleKey } from "@/lib/types";

export const SETTINGS = {
    enrolmentMs: 10 * TIME_MS.minute,
    backupCodeCount: 8,
    secretLength: 32,
    issuer: "Haulr",
    passwordAttempts: 5,
    passwordLockSeconds: 300,
    revokeWithinMinutes: 5,
    quietStepMinutes: 30,
    timeFormat: "MMM d, h:mm a",
} as const;

export const MFA_REQUIRED_ROLES: readonly RoleKey[] = ["shipper.admin", "shipper.finance", "shipper.approver", "carrier.admin", "org.security", ...ROLE_GROUPS.internal];

export const CRITICAL_EVENTS: readonly NotificationEvent[] = ["securityChanged", "complianceChanged", "exceptionHandedOff"];

export const NOTIFICATION_CHANNELS = updateNotificationPreferenceDtoSchema.shape.channel.options;

export const QUIET_HOURS_DEFAULT = { enabled: false, start: "22:00", end: "07:00" } as const;

const MINUTES_PER_DAY = 24 * 60;

export const QUIET_TIMES = Array.from({ length: MINUTES_PER_DAY / SETTINGS.quietStepMinutes }, (_, index) => {
    const minutes = index * SETTINGS.quietStepMinutes;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

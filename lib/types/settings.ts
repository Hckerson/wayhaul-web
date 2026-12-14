import type { NotificationChannelsDto, QuietHoursDto, SessionDto } from "@/lib/contract/schemas";
import type { NotificationEvent } from "@/lib/types/notifications";

export type NotificationChannel = keyof NotificationChannelsDto;

export interface MockSessionSeed {
    device: string;
    browser: string;
    kind: SessionDto["kind"];
    city: string | null;
    signedInMinutesAgo: number;
    activeMinutesAgo: number;
}

export type MockSession = Omit<SessionDto, "current">;

export interface MockEnrolment {
    id: string;
    secret: string;
    expiresAt: number;
}

export interface MockSettings {
    passwordChangedAt: string | null;
    mfaEnrolledAt: string | null;
    backupCodes: string[];
    enrolment: MockEnrolment | null;
    sessions: MockSession[];
    preferences: Map<NotificationEvent, NotificationChannelsDto>;
    quietHours: QuietHoursDto;
    updatedAt: string;
    passwordAttempts: number;
    passwordLockedUntil: number | null;
}

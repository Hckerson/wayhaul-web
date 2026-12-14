import type { ActionFailure } from "@/lib/types/api";
import type { AvatarUploadRequestDto } from "@/lib/contract/schemas";

export type ProfileField = "fullName" | "phoneNumber";

export interface ProfileValues {
    fullName: string;
    phoneNumber: string;
}

export interface MockProfile {
    userId: string;
    phoneNumber: string | null;
    avatarId: string | null;
    version: number;
    updatedAt: string;
    updatedBy: string | null;
    pendingEmail: { address: string; token: string; requestedAt: string; resendAvailableAt: string } | null;
    reauthAttempts: number;
    reauthLockedUntil: number | null;
}

export interface MockAvatarUpload {
    id: string;
    userId: string;
    contentType: AvatarUploadRequestDto["contentType"];
    sizeBytes: number;
}

export interface MockProfileSeed {
    phoneNumber?: string;
    pendingEmail?: { address: string; token: string; minutesAgo: number };
}

export type ReauthResult = { ok: true; data: null } | (ActionFailure & { attemptsRemaining?: number; codeRequired?: boolean });

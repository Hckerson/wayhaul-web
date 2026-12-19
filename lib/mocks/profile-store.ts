import { TIME_MS } from "@/lib/constants";
import { MOCK_PROFILES } from "@/lib/data/mocks/profiles";
import { PROFILE } from "@/lib/profile/constants";
import type { MockAvatarUpload, MockProfile } from "@/lib/types";

interface ProfileStore {
    profiles: Map<string, MockProfile>;
    uploads: Map<string, MockAvatarUpload>;
    blobs: Map<string, Uint8Array<ArrayBuffer>>;
}

const holder = globalThis as typeof globalThis & { haulrProfiles?: ProfileStore };

const seeded = (userId: string, now: number): MockProfile => {
    const seed = MOCK_PROFILES[userId];
    const pending = seed?.pendingEmail;
    const requestedAt = pending ? now - pending.minutesAgo * TIME_MS.minute : now;
    return {
        userId,
        phoneNumber: seed?.phoneNumber ?? null,
        avatarId: null,
        version: 1,
        updatedAt: new Date(requestedAt).toISOString(),
        updatedBy: null,
        pendingEmail: pending
            ? { address: pending.address, token: pending.token, requestedAt: new Date(requestedAt).toISOString(), resendAvailableAt: new Date(requestedAt + PROFILE.resendWaitMs).toISOString() }
            : null,
        reauthAttempts: 0,
        reauthLockedUntil: null,
    };
};

export const profileStore = (): ProfileStore => (holder.haulrProfiles ??= { profiles: new Map(), uploads: new Map(), blobs: new Map() });

export const profileOf = (userId: string) => {
    const { profiles } = profileStore();
    const found = profiles.get(userId);
    if (found) return found;
    const created = seeded(userId, new Date().getTime());
    profiles.set(userId, created);
    return created;
};

export const profileByToken = (token: string) => {
    Object.keys(MOCK_PROFILES).forEach(profileOf);
    return [...profileStore().profiles.values()].find((profile) => profile.pendingEmail?.token === token) ?? null;
};

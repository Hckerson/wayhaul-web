import { jwtVerify } from "jose";
import type { ProfileDto } from "@/lib/contract/schemas";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_PROFILE_MESSAGES as messages } from "@/lib/data/mocks/profiles";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { fail } from "@/lib/mocks/http";
import { profileOf } from "@/lib/mocks/profile-store";
import { MOCK_TOKEN_ALGORITHM, MOCK_TOKEN_SECRET } from "@/lib/mocks/session-token";
import { PROFILE } from "@/lib/profile/constants";
import type { MockProfile } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

export const managedBy = (caller: MockCaller) => {
    const organisation = caller.organisation ? MOCK_ORGANISATIONS[caller.organisation] : null;
    return organisation?.sso ? organisation.name : null;
};

export const toProfile = (caller: MockCaller, profile: MockProfile = profileOf(caller.user.id)): ProfileDto => ({
    id: caller.user.id,
    fullName: caller.user.name,
    email: caller.user.email,
    phoneNumber: profile.phoneNumber,
    avatarUrl: profile.avatarId ? `${PROFILE.avatarHost}/${profile.avatarId}` : null,
    roles: caller.user.roles,
    organisation: caller.organisation ? { id: caller.organisation, name: MOCK_ORGANISATIONS[caller.organisation].name } : null,
    managedBy: managedBy(caller),
    mfa: caller.user.mfa,
    pendingEmail: profile.pendingEmail ? { address: profile.pendingEmail.address, requestedAt: profile.pendingEmail.requestedAt, resendAvailableAt: profile.pendingEmail.resendAvailableAt } : null,
    version: profile.version,
    updatedAt: profile.updatedAt,
    updatedBy: profile.updatedBy,
});

export const touch = (profile: MockProfile, caller: MockCaller) => Object.assign(profile, { version: profile.version + 1, updatedAt: new Date().toISOString(), updatedBy: caller.user.name });

export const staleProfile = (profile: MockProfile, version: number, path: string) =>
    version === profile.version ? null : fail(HTTP_STATUS.preconditionFailed, messages.stale, path, undefined, { changedBy: profile.updatedBy, changedAt: profile.updatedAt });

export const managedRefusal = (caller: MockCaller, path: string) => {
    const provider = managedBy(caller);
    return provider ? fail(HTTP_STATUS.forbidden, fillTemplate(messages.managed, { provider }), path) : null;
};

export const withReason = (response: ReturnType<typeof fail>, reason: string) => ({ ...response, body: { ...(typeof response.body === "object" ? response.body : {}), reason } });

export const signedInRecently = async (token: string | undefined) => {
    const verified = token ? await jwtVerify(token, MOCK_TOKEN_SECRET, { algorithms: [MOCK_TOKEN_ALGORITHM] }).catch(() => null) : null;
    const claims = verified?.payload;
    const authTime = typeof claims?.authTime === "number" ? claims.authTime : claims?.iat;
    return authTime !== undefined && new Date().getTime() - authTime * TIME_MS.second < PROFILE.reauthWindowMs;
};

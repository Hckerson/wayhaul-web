import { nanoid } from "nanoid";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import { MOCK_PROFILE_MESSAGES as messages } from "@/lib/data/mocks/profiles";
import { SIGNATURES } from "@/lib/mocks/documents";
import { recordCallerAudit } from "@/lib/mocks/audit-store";
import { withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { profileOf, profileStore } from "@/lib/mocks/profile-store";
import { managedRefusal, staleProfile, toProfile, touch } from "@/lib/mocks/profile-views";
import { DOCUMENT_RULES } from "@/lib/loads/constants";
import { PROFILE } from "@/lib/profile/constants";
import { avatarRequestSchema, updateProfileSchema } from "@/lib/validations/profile";
import { profileVersionDtoSchema } from "@/lib/contract/schemas";

export const viewProfile = withCaller((_request, _params, caller) => ok(HTTP_STATUS.ok, toProfile(caller)));

export const updateProfile = withCaller(({ path, body }, _params, caller) => {
    const input = updateProfileSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const profile = profileOf(caller.user.id);
    const { fullName, phoneNumber, version } = input.data;
    const renaming = fullName !== undefined && fullName !== caller.user.name;
    const refused = (renaming ? managedRefusal(caller, path) : null) ?? staleProfile(profile, version, path);
    if (refused) return refused;
    const changes = [
        ...(renaming ? [{ field: messages.auditFields.name, before: caller.user.name, after: fullName }] : []),
        ...(phoneNumber !== undefined && (phoneNumber || null) !== profile.phoneNumber ? [{ field: messages.auditFields.phone, before: profile.phoneNumber, after: phoneNumber || null }] : []),
    ];
    if (renaming) caller.user.name = fullName;
    if (phoneNumber !== undefined) profile.phoneNumber = phoneNumber || null;
    touch(profile, caller);
    if (changes.length > 0) recordCallerAudit(caller, { action: "profile.updated", target: { type: "user", id: caller.user.id, label: caller.user.name }, reason: null, changes });
    return ok(HTTP_STATUS.ok, toProfile(caller, profile));
});

export const requestAvatar = withCaller(({ path, body }, _params, caller) => {
    const input = avatarRequestSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const id = nanoid();
    profileStore().uploads.set(id, { id, userId: caller.user.id, contentType: input.data.contentType, sizeBytes: input.data.sizeBytes });
    return ok(HTTP_STATUS.created, { uploadId: id, uploadUrl: `${PROFILE.avatarHost}/${id}`, expiresAt: new Date(new Date().getTime() + DOCUMENT_RULES.signedUrlSeconds * TIME_MS.second).toISOString() });
});

export const completeAvatar = withCaller(({ path, body }, { uploadId }, caller) => {
    const store = profileStore();
    const upload = store.uploads.get(uploadId);
    const input = profileVersionDtoSchema.safeParse(body);
    if (!upload || upload.userId !== caller.user.id) return fail(HTTP_STATUS.notFound, messages.missing, path);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const profile = profileOf(caller.user.id);
    const stale = staleProfile(profile, input.data.version, path);
    if (stale) return stale;
    const stored = store.blobs.get(uploadId);
    if (!stored) return fail(HTTP_STATUS.conflict, messages.notUploaded, path);
    if (stored.length !== upload.sizeBytes || !SIGNATURES[upload.contentType].every((byte, index) => stored[index] === byte)) return fail(HTTP_STATUS.unprocessable, messages.mismatch, path);
    profile.avatarId = uploadId;
    touch(profile, caller);
    return ok(HTTP_STATUS.ok, toProfile(caller, profile));
});

export const removeAvatar = withCaller(({ path, body }, _params, caller) => {
    const input = profileVersionDtoSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.unprocessable, messages.invalid, path);
    const profile = profileOf(caller.user.id);
    const stale = staleProfile(profile, input.data.version, path);
    if (stale) return stale;
    profile.avatarId = null;
    touch(profile, caller);
    return ok(HTTP_STATUS.ok, toProfile(caller, profile));
});

export const avatarImage = (uploadId: string) => {
    const store = profileStore();
    const upload = store.uploads.get(uploadId);
    const blob = store.blobs.get(uploadId);
    return upload && blob ? { contentType: upload.contentType, blob } : null;
};

export const storeAvatar = (uploadId: string, bytes: Uint8Array<ArrayBuffer>) => {
    const store = profileStore();
    if (!store.uploads.has(uploadId)) return false;
    store.blobs.set(uploadId, bytes);
    return true;
};

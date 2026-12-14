import { z } from "zod";
import { avatarUploadRequestDtoSchema, avatarUploadTicketDtoSchema, changeEmailDtoSchema, profileDtoSchema, reauthenticateDtoSchema, reauthRefusalDtoSchema, updateProfileDtoSchema } from "@/lib/contract/schemas";
import { MFA_CODE_LENGTH } from "@/lib/constants";
import { PHONE_PATTERN, PROFILE } from "@/lib/profile/constants";
import { enveloped } from "@/lib/validations/freight";

export const profileNameSchema = z.string().trim().min(PROFILE.nameMin).max(PROFILE.nameMax);

export const profilePhoneSchema = z.string().trim().regex(PHONE_PATTERN).max(PROFILE.phoneMax);

export const updateProfileSchema = updateProfileDtoSchema.extend({
    fullName: profileNameSchema.optional(),
    phoneNumber: profilePhoneSchema.nullable().optional(),
});

export const changeEmailSchema = changeEmailDtoSchema.extend({ newEmail: z.string().trim().toLowerCase().email().max(254) });

export const avatarRequestSchema = avatarUploadRequestDtoSchema.extend({ sizeBytes: z.number().int().min(1).max(PROFILE.avatarMaxBytes) });

export const reauthenticateSchema = reauthenticateDtoSchema.extend({
    code: z.string().trim().min(MFA_CODE_LENGTH).max(16).optional(),
});

export const reauthDetailsSchema = reauthRefusalDtoSchema.partial().extend({ attemptsRemaining: z.number().int().nonnegative().optional() });

export const profileEnvelopeSchema = enveloped(profileDtoSchema);
export const avatarTicketEnvelopeSchema = enveloped(avatarUploadTicketDtoSchema);

import { z } from "zod";
import {
    changePasswordDtoSchema,
    confirmMfaDtoSchema,
    mfaBackupCodesDtoSchema,
    mfaEnrolmentDtoSchema,
    notificationPreferencesDtoSchema,
    quietHoursDtoSchema,
    securityDtoSchema,
    sessionDtoSchema,
    updateNotificationPreferenceDtoSchema,
} from "@/lib/contract/schemas";
import { MFA_CODE_LENGTH, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/constants";
import { enveloped } from "@/lib/validations/freight";

const knownZone = (timeZone: string) => {
    try {
        return Boolean(new Intl.DateTimeFormat("en-US", { timeZone }).resolvedOptions().timeZone);
    } catch {
        return false;
    }
};

export const changePasswordSchema = changePasswordDtoSchema.extend({
    currentPassword: z.string().min(1, "missing"),
    newPassword: z.string().min(1, "missing").min(PASSWORD_MIN_LENGTH, "short").max(PASSWORD_MAX_LENGTH, "long"),
});

export const confirmMfaSchema = confirmMfaDtoSchema.extend({
    enrolmentId: z.string().min(1),
    code: z.string().trim().regex(/^\d+$/, "invalid").length(MFA_CODE_LENGTH, "invalid"),
});

export const updatePreferenceSchema = updateNotificationPreferenceDtoSchema;

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time");

export const quietHoursSchema = quietHoursDtoSchema
    .extend({ start: clock, end: clock })
    .refine(({ start, end }) => start !== end, { path: ["end"], message: "same" })
    .refine(({ timeZone }) => knownZone(timeZone), { path: ["timeZone"], message: "zone" });

export const securityEnvelopeSchema = enveloped(securityDtoSchema);
export const enrolmentEnvelopeSchema = enveloped(mfaEnrolmentDtoSchema);
export const backupCodesEnvelopeSchema = enveloped(mfaBackupCodesDtoSchema);
export const sessionsEnvelopeSchema = enveloped(z.array(sessionDtoSchema));
export const preferencesEnvelopeSchema = enveloped(notificationPreferencesDtoSchema);

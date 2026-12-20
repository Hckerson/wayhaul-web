import type { MockProfileSeed } from "@/lib/types";

export const MOCK_PROFILES: Record<string, MockProfileSeed> = {
    usr_dispatch: { phoneNumber: "+1 312 555 0142" },
    usr_juniper: { phoneNumber: "+1 503 555 0110" },
    usr_approver: { phoneNumber: "+1 312 555 0177" },
    usr_carrier: { phoneNumber: "+1 816 555 0187" },
    usr_bluemesa: { phoneNumber: "+1 505 555 0163", pendingEmail: { address: "mara.quintero@bluemesa.example", token: "eml_bluemesa", minutesAgo: 30 } },
    usr_ops: { phoneNumber: "+1 773 555 0101" },
    usr_finance: { phoneNumber: "+1 773 555 0102" },
    usr_support: { phoneNumber: "+1 773 555 0103" },
    usr_harbor_sso: { phoneNumber: "+1 206 555 0175" },
};

export const MOCK_PROFILE_MESSAGES = {
    auditFields: { name: "Name", phone: "Phone" },
    managed: "Your name and email are managed by {provider}",
    invalid: "Validation failed",
    stale: "Your profile changed since you opened it",
    reauth: "Confirm it's you to change your email",
    taken: "That email is already in use",
    same: "That's already your email",
    noPending: "There's no email change waiting",
    resendWait: "Wait before sending another verification email",
    password: "That password isn't right",
    code: "That code isn't right",
    codeRequired: "Enter the code from your authenticator app",
    locked: "Too many attempts",
    notUploaded: "The photo hasn't reached storage yet",
    mismatch: "The stored file isn't the image you chose",
    missing: "Upload not found",
    linkDead: "This verification link is invalid or was already used",
} as const;

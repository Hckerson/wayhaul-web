import { routes } from "@/lib/contract/routes";
import { completeAvatar, removeAvatar, requestAvatar, updateProfile, viewProfile } from "@/lib/mocks/profile";
import { cancelEmail, changeEmail, reauthenticate, resendEmail } from "@/lib/mocks/profile-email";
import type { MockHandler } from "@/lib/types";

export const PROFILE_HANDLERS: Record<string, MockHandler> = {
    [`GET ${routes.usersProfile()}`]: viewProfile,
    [`PATCH ${routes.usersUpdateProfile()}`]: updateProfile,
    [`POST ${routes.usersRequestAvatar()}`]: requestAvatar,
    [`POST ${routes.usersRemoveAvatar()}`]: removeAvatar,
    [`POST ${routes.usersCompleteAvatar(":uploadId")}`]: completeAvatar,
    [`POST ${routes.usersChangeEmail()}`]: changeEmail,
    [`POST ${routes.usersResendEmail()}`]: resendEmail,
    [`POST ${routes.usersCancelEmail()}`]: cancelEmail,
    [`POST ${routes.authReauthenticate()}`]: reauthenticate,
};

"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { profileEnvelopeSchema } from "@/lib/validations/profile";

export const completeAvatarUpload = withSessionAction(async (_context, uploadId: string, version: number) =>
    backendMutation(routes.usersCompleteAvatar(pathSegment(uploadId)), { version }, profileEnvelopeSchema),
);

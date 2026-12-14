"use server";
import { routes } from "@/lib/contract/routes";
import type { AvatarUploadRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { avatarRequestSchema, avatarTicketEnvelopeSchema } from "@/lib/validations/profile";

export const requestAvatarUpload = withSessionAction(async (_context, input: AvatarUploadRequestDto) => {
    const parsed = avatarRequestSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.usersRequestAvatar(), parsed.data, avatarTicketEnvelopeSchema) : invalidInput();
});

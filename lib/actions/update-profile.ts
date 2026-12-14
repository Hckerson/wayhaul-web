"use server";
import { routes } from "@/lib/contract/routes";
import type { UpdateProfileDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { profileEnvelopeSchema, updateProfileSchema } from "@/lib/validations/profile";

export const updateProfile = withSessionAction(async (_context, input: UpdateProfileDto) => {
    const parsed = updateProfileSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.usersUpdateProfile(), parsed.data, profileEnvelopeSchema, "PATCH") : invalidInput();
});

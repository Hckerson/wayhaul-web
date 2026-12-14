"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { profileEnvelopeSchema } from "@/lib/validations/profile";

export const removeAvatar = withSessionAction(async (_context, version: number) => backendMutation(routes.usersRemoveAvatar(), { version }, profileEnvelopeSchema));

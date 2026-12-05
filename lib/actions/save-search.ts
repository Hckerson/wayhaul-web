"use server";
import { routes } from "@/lib/contract/routes";
import type { CreateSavedSearchDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { savedSearchCreateSchema, savedSearchEnvelopeSchema } from "@/lib/validations/saved";

export const saveSearch = withSessionAction(async (_context, input: CreateSavedSearchDto) => {
    const parsed = savedSearchCreateSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.savedSearchesCreate(), parsed.data, savedSearchEnvelopeSchema) : invalidInput();
});

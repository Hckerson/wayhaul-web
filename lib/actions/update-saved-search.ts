"use server";
import { routes } from "@/lib/contract/routes";
import type { UpdateSavedSearchDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { savedSearchEnvelopeSchema, savedSearchUpdateSchema } from "@/lib/validations/saved";

export const updateSavedSearch = withSessionAction(async (_context, searchId: string, input: UpdateSavedSearchDto) => {
    const parsed = savedSearchUpdateSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.savedSearchesUpdate(pathSegment(searchId)), parsed.data, savedSearchEnvelopeSchema, "PATCH") : invalidInput();
});

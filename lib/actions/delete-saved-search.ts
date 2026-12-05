"use server";
import { routes } from "@/lib/contract/routes";
import type { DeleteSavedSearchDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { savedSearchDeletedEnvelopeSchema, savedSearchDeleteSchema } from "@/lib/validations/saved";

export const deleteSavedSearch = withSessionAction(async (_context, searchId: string, input: DeleteSavedSearchDto) => {
    const parsed = savedSearchDeleteSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.savedSearchesRemove(pathSegment(searchId)), parsed.data, savedSearchDeletedEnvelopeSchema, "DELETE") : invalidInput();
});

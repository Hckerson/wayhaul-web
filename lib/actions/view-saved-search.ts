"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { savedSearchEnvelopeSchema } from "@/lib/validations/saved";

export const viewSavedSearch = withSessionAction(async (_context, searchId: string) =>
    backendMutation(routes.savedSearchesViewed(pathSegment(searchId)), {}, savedSearchEnvelopeSchema),
);

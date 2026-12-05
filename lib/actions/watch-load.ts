"use server";
import { routes } from "@/lib/contract/routes";
import type { LoadWatchRequestDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { loadWatchEnvelopeSchema, loadWatchRequestSchema } from "@/lib/validations/attention";

export const watchLoad = withSessionAction(async (_context, loadId: string, input: LoadWatchRequestDto) => {
    const parsed = loadWatchRequestSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.loadBoardWatch(pathSegment(loadId)), parsed.data, loadWatchEnvelopeSchema) : invalidInput();
});

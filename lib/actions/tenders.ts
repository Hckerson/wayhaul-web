"use server";
import { routes } from "@/lib/contract/routes";
import type { TenderDeclineDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { tenderDeclineSchema, tenderProgressEnvelopeSchema } from "@/lib/validations/tenders";

export const skipTender = withSessionAction(async (_context, loadId: string) => backendMutation(routes.tendersSkip(pathSegment(loadId)), {}, tenderProgressEnvelopeSchema));

export const declineTender = withSessionAction(async (_context, loadId: string, input: TenderDeclineDto) => {
    const parsed = tenderDeclineSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.tendersDecline(pathSegment(loadId)), parsed.data, tenderProgressEnvelopeSchema) : invalidInput();
});

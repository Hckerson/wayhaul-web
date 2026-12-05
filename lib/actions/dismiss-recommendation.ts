"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { dismissalEnvelopeSchema } from "@/lib/validations/attention";

export const dismissRecommendation = withSessionAction(async (_context, loadId: string) =>
    backendMutation(routes.fleetDismissRecommendation(pathSegment(loadId)), {}, dismissalEnvelopeSchema),
);

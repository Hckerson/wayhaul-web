"use server";
import { routes } from "@/lib/contract/routes";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { requesterContextEnvelopeSchema, requesterLookupSchema, ticketReferenceSchema } from "@/lib/validations/support-console";

export const linkRequester = withSessionAction(async (_context, reference: string, query: string) => {
    const ref = ticketReferenceSchema.safeParse(reference);
    const body = requesterLookupSchema.safeParse({ query });
    return ref.success && body.success ? refusalMutation(routes.supportLinkRequester(pathSegment(ref.data)), body.data, requesterContextEnvelopeSchema) : invalidInput();
}, SUPPORT_ROLES);

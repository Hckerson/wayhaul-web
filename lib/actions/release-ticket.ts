"use server";
import { routes } from "@/lib/contract/routes";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { ticketEnvelopeSchema, ticketReferenceSchema, ticketVersionSchema } from "@/lib/validations/support-console";

export const releaseTicket = withSessionAction(async (_context, reference: string, version: number) => {
    const ref = ticketReferenceSchema.safeParse(reference);
    const body = ticketVersionSchema.safeParse({ version });
    return ref.success && body.success ? refusalMutation(routes.supportRelease(pathSegment(ref.data)), body.data, ticketEnvelopeSchema) : invalidInput();
}, SUPPORT_ROLES);

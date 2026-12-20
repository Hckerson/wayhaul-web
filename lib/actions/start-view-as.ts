"use server";
import { routes } from "@/lib/contract/routes";
import type { StartViewAsDto } from "@/lib/contract/schemas";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { invalidInput } from "@/lib/utils/action-result";
import { pathSegment } from "@/lib/utils/backend-mutation";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { beginViewAs } from "@/lib/utils/session";
import { withSessionAction } from "@/lib/utils/with-action";
import { startViewAsSchema, ticketReferenceSchema, viewAsSessionEnvelopeSchema } from "@/lib/validations/support-console";

export const startViewAs = withSessionAction(async (_context, reference: string, input: StartViewAsDto) => {
    const ref = ticketReferenceSchema.safeParse(reference);
    const body = startViewAsSchema.safeParse(input);
    if (!ref.success || !body.success) return invalidInput();
    const result = await refusalMutation(routes.supportStartViewAs(pathSegment(ref.data)), body.data, viewAsSessionEnvelopeSchema);
    if (!result.ok) return result;
    const { accessToken, ...session } = result.data;
    await beginViewAs(accessToken);
    return { ok: true, data: session };
}, SUPPORT_ROLES);

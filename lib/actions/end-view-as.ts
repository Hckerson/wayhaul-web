"use server";
import { routes } from "@/lib/contract/routes";
import type { EndViewAsDto } from "@/lib/contract/schemas";
import { refusalMutation } from "@/lib/utils/refusal-mutation";
import { finishViewAs } from "@/lib/utils/session";
import { withSessionAction } from "@/lib/utils/with-action";
import { endViewAsSchema, viewAsEndEnvelopeSchema } from "@/lib/validations/support-console";

export const endViewAs = withSessionAction(async (_context, cause: EndViewAsDto["cause"]) => {
    const body = endViewAsSchema.safeParse({ cause });
    const result = await refusalMutation(routes.supportEndViewAs(), body.success ? body.data : { cause: "ended" }, viewAsEndEnvelopeSchema);
    await finishViewAs();
    return result;
});

"use server";
import { routes } from "@/lib/contract/routes";
import type { MarkNotificationsReadDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { unreadCountEnvelopeSchema } from "@/lib/validations/freight";
import { markSelectedReadSchema } from "@/lib/validations/notifications";

export const markNotificationsRead = withSessionAction(async (_context, input: MarkNotificationsReadDto) => {
    const parsed = markSelectedReadSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.notificationsMarkSelectedRead(), parsed.data, unreadCountEnvelopeSchema) : invalidInput();
});

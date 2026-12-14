"use server";
import { routes } from "@/lib/contract/routes";
import { backendMutation } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import type { MarkAllNotificationsReadDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { unreadCountEnvelopeSchema } from "@/lib/validations/freight";
import { markAllReadSchema } from "@/lib/validations/notifications";

export const markAllNotificationsRead = withSessionAction(async (_context, input: MarkAllNotificationsReadDto = {}) => {
    const parsed = markAllReadSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.notificationsMarkAllRead(), parsed.data, unreadCountEnvelopeSchema) : invalidInput();
});

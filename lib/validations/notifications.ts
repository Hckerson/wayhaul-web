import { z } from "zod";
import { markAllNotificationsReadDtoSchema, markNotificationsReadDtoSchema, notificationDtoSchema } from "@/lib/contract/schemas";
import { NOTIFICATION_FEED } from "@/lib/notifications/constants";
import { pageQuerySchema } from "@/lib/validations/freight";

export const notificationQuerySchema = pageQuerySchema.extend({
    unread: z.literal("true").optional(),
    event: z
        .string()
        .transform((text) => text.split(",").filter(Boolean))
        .pipe(z.array(notificationDtoSchema.shape.event))
        .optional(),
});

export const markAllReadSchema = markAllNotificationsReadDtoSchema.extend({ upTo: z.string().min(1).optional() });

export const markSelectedReadSchema = markNotificationsReadDtoSchema.extend({ ids: z.array(z.string().min(1)).min(1).max(NOTIFICATION_FEED.selectMax) });

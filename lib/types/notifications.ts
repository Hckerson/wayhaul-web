import type { NotificationDto } from "@/lib/contract/schemas";
import type { NOTIFICATION_GROUPS } from "@/lib/notifications/constants";

export type NotificationEvent = NotificationDto["event"];

export type NotificationGroup = keyof typeof NOTIFICATION_GROUPS;

export interface NotificationFilters {
    unread: boolean;
    group: NotificationGroup | null;
}

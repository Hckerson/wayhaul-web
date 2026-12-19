import { nanoid } from "nanoid";
import type { NotificationDto } from "@/lib/contract/schemas";
import { freightStore } from "@/lib/mocks/freight-store";
import { mockStore } from "@/lib/mocks/store";
import type { RoleKey } from "@/lib/types";

export type NotificationSubject = Partial<Pick<NotificationDto, "loadId" | "amendmentId" | "approvalId" | "exceptionId" | "invoiceId" | "threadId" | "exportId" | "exportDataset">>;

export const membersOf = (organisation: string | null, roles: readonly RoleKey[]) => {
    const { users, memberships } = mockStore();
    return [...users.values()].filter((user) => organisation !== null && memberships.get(user.email.toLowerCase()) === organisation && user.roles.some((role) => roles.includes(role))).map((user) => user.id);
};

export const userIdOf = (email: string) => mockStore().users.get(email.toLowerCase())?.id ?? null;

export const notify = (userIds: readonly (string | null)[], event: NotificationDto["event"], subject: NotificationSubject, options: { id?: (userId: string) => string; at?: number; read?: boolean } = {}) => {
    const { notifications } = freightStore();
    const createdAt = new Date(options.at ?? new Date().getTime()).toISOString();
    userIds.forEach((userId) => {
        if (!userId) return;
        const id = options.id?.(userId) ?? `ntf_${nanoid()}`;
        if (notifications.has(id)) return;
        notifications.set(id, { id, userId, event, loadId: subject.loadId ?? null, ...subject, createdAt, readAt: options.read ? createdAt : null });
    });
};

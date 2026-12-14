"use client";
import clsx from "clsx";
import Link from "next/link";
import Checkbox from "@/components/ui/checkbox";
import { useSession } from "@/components/providers/session-provider";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import type { NotificationDto } from "@/lib/contract/schemas";
import { NOTIFICATION_COPY as copy } from "@/lib/data/notifications";
import { NOTIFICATIONS_PAGE_COPY } from "@/lib/data/notifications-page";
import { useMarkRead } from "@/lib/hooks/use-notifications";
import { minutesSince } from "@/lib/loads/tracking";
import { notificationHref } from "@/lib/notifications/href";
import { ageOf } from "@/lib/tracking/view";
import { FOCUS_RING } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    notification: NotificationDto;
    now: number | null;
    onOpen?: () => void;
    selection?: { selected: boolean; onToggle: (selected: boolean) => void };
}

const ROW = "flex min-w-0 flex-1 gap-2.5 px-3 py-2.5 text-xs transition-colors";

export default function NotificationItem({ notification, now, onOpen, selection }: Props) {
    const { id, event, loadId, threadId, createdAt, readAt } = notification;
    const markRead = useMarkRead();
    const unread = readAt === null;
    const text = fillTemplate(copy.events[event], { reference: loadId ?? (threadId ? copy.noTicket : copy.noLoad) });
    const age = now === null ? null : ageOf(minutesSince(createdAt, now));
    const href = notificationHref(notification, hasAnyRole(useSession()?.roles ?? [], ROLE_GROUPS.driver));

    const open = () => {
        if (unread) markRead.mutate(id);
        onOpen?.();
    };

    const body = (
        <>
            <span aria-hidden className={clsx("mt-1.5 size-1.5 shrink-0 rounded-full", unread ? "bg-accent" : "bg-border-dark")} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={unread ? "text-text" : "text-text-secondary"}>{text}</span>
                <span className="text-text-muted">
                    {unread ? `${copy.unreadTag} · ` : ""}
                    {age}
                </span>
            </span>
        </>
    );

    return (
        <li className="border-border flex items-start border-b last:border-b-0">
            {selection && unread ? (
                <span className="py-2.5 pl-3">
                    <Checkbox isSelected={selection.selected} onChange={selection.onToggle}>
                        <span className="sr-only">{fillTemplate(NOTIFICATIONS_PAGE_COPY.select, { text })}</span>
                    </Checkbox>
                </span>
            ) : selection ? (
                <span aria-hidden className="w-9 shrink-0" />
            ) : null}
            {href ? (
                <Link href={href} onClick={open} className={clsx(ROW, "hover:bg-background-muted", FOCUS_RING)}>
                    {body}
                </Link>
            ) : (
                <div className={ROW}>{body}</div>
            )}
        </li>
    );
}

"use client";
import { Laptop, Mobile, Tablet } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import StatusLabel from "@/components/ui/status-label";
import type { SessionDto } from "@/lib/contract/schemas";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { SETTINGS } from "@/lib/settings/constants";
import type { IconGlyph } from "@/lib/types";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    session: SessionDto;
    onRevoke: () => void;
}

const copy = SETTINGS_COPY.sessions;
const ICONS: Record<SessionDto["kind"], IconGlyph> = { desktop: Laptop, phone: Mobile, tablet: Tablet };

export default function SettingsSessionRow({ session, onRevoke }: Props) {
    const Icon = ICONS[session.kind];
    const when = (template: string, time: string) => fillTemplate(template, { time: dateFormatter(time, SETTINGS.timeFormat) });

    return (
        <li className="flex items-center gap-3 px-4 py-3 text-sm">
            <Icon aria-hidden className="text-text-muted size-4 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-text truncate">
                    {session.device} · {session.browser}
                </span>
                <span className="text-text-muted text-xs">
                    {session.city ?? copy.unknownCity} · {session.current ? when(copy.signedIn, session.signedInAt) : when(copy.active, session.lastActiveAt)}
                </span>
            </div>
            {session.current ? (
                <StatusLabel label={copy.current} tone="live" />
            ) : (
                <Button tone="quiet" size="sm" onPress={onRevoke} aria-label={fillTemplate(copy.revokeLabel, { device: session.device })}>
                    {copy.revoke}
                </Button>
            )}
        </li>
    );
}

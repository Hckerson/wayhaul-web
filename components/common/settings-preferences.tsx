"use client";
import SectionFailure from "@/components/common/section-failure";
import SettingsQuietHours from "@/components/common/settings-quiet-hours";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import Switch from "@/components/ui/switch";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { NotificationPreferenceDto } from "@/lib/contract/schemas";
import { NOTIFICATIONS_PAGE_COPY } from "@/lib/data/notifications-page";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { PREFERENCE_EVENT_LABELS } from "@/lib/data/settings/events";
import { useNotificationPreferences } from "@/lib/hooks/use-notification-preferences";
import { NOTIFICATION_GROUP_KEYS, NOTIFICATION_GROUPS } from "@/lib/notifications/constants";
import { NOTIFICATION_CHANNELS } from "@/lib/settings/constants";
import type { NotificationChannel } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

const copy = SETTINGS_COPY.preferences;

export default function SettingsPreferences() {
    const { query, update } = useNotificationPreferences();
    const announce = useAnnounce();
    const preferences = query.data;

    if (!preferences) {
        return query.isError ? <SectionFailure label={copy.label} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} /> : <Skeleton lines={8} />;
    }

    const channels = NOTIFICATION_CHANNELS.filter((channel) => channel !== "sms" || preferences.smsAvailable);
    const byEvent = new Map(preferences.events.map((entry) => [entry.event, entry]));
    const flip = (entry: NotificationPreferenceDto, channel: NotificationChannel, enabled: boolean) => {
        const words = { channel: copy.channels[channel], event: PREFERENCE_EVENT_LABELS[entry.event] };
        update.mutate(
            { event: entry.event, channel, enabled },
            {
                onSuccess: () => announce({ message: fillTemplate(copy.saved, { ...words, state: enabled ? copy.states.on : copy.states.off }) }),
                onError: () => announce({ message: fillTemplate(copy.failed, words), tone: "assertive" }),
            },
        );
    };
    const saving = (entry: NotificationPreferenceDto, channel: NotificationChannel) => update.isPending && update.variables?.event === entry.event && update.variables.channel === channel;

    return (
        <Panel label={copy.label} flush>
            <div className="flex flex-col gap-4 px-4 py-3">
                <p className="text-text-secondary text-xs">{copy.intro}</p>
                {preferences.smsAvailable ? null : <p className="text-text-muted border-border border-l-2 pl-3 text-xs">{copy.noPhone}</p>}
                {NOTIFICATION_GROUP_KEYS.map((group) => (
                    <section key={group} aria-labelledby={`preference-group-${group}`} className="flex flex-col">
                        <h3 id={`preference-group-${group}`} className="haulr-label text-text-muted border-border border-b pb-1.5">
                            {NOTIFICATIONS_PAGE_COPY.groups[group]}
                        </h3>
                        <ul className="divide-border flex flex-col divide-y">
                            {NOTIFICATION_GROUPS[group].map((event) => {
                                const entry = byEvent.get(event);
                                if (!entry) return null;
                                const labelId = `preference-${event}`;
                                return (
                                    <li key={event} role="group" aria-labelledby={labelId} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-start sm:justify-between">
                                        <span id={labelId} className="text-text text-sm">
                                            {PREFERENCE_EVENT_LABELS[event]}
                                        </span>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                                            {channels.map((channel) => (
                                                <Switch
                                                    key={channel}
                                                    size="sm"
                                                    label={copy.channels[channel]}
                                                    isSelected={entry.channels[channel]}
                                                    onChange={(enabled) => flip(entry, channel, enabled)}
                                                    pending={saving(entry, channel)}
                                                    lockedReason={entry.locked && channel === "inApp" ? copy.locked : undefined}
                                                    className="sm:max-w-56"
                                                />
                                            ))}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}
            </div>
            <SettingsQuietHours quietHours={preferences.quietHours} />
        </Panel>
    );
}
